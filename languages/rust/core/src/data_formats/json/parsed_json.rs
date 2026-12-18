use super::{JsonError, JsonValue, ObjectEntries};

/// Deepest nesting of arrays and objects, so deep input fails instead of overflowing the stack.
const MAX_JSON_DEPTH: usize = 1000;
const HEX_DIGITS: usize = 4;

/// The value of JSON text, read like JavaScript's `JSON.parse`: a repeated key keeps its first
/// place and takes the last value. Unpaired `\u` surrogate escapes become U+FFFD.
///
/// # Errors
/// A `JsonError` when the text is not valid JSON or nests deeper than 1000 levels.
pub fn parsed_json(text: &str) -> Result<JsonValue, JsonError> {
    let mut reader = Reader {
        chars: text.chars().collect(),
        position: 0,
        depth: 0,
    };
    reader.skip_white_space();
    let value = reader.read_value()?;
    reader.skip_white_space();
    if reader.position < reader.chars.len() {
        return Err(reader.error("unexpected character after the value"));
    }
    Ok(value)
}

struct Reader {
    chars: Vec<char>,
    position: usize,
    depth: usize,
}

impl Reader {
    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn error(&self, reason: &str) -> JsonError {
        JsonError {
            reason: reason.to_string(),
            position: self.position,
        }
    }

    fn skip_white_space(&mut self) {
        while matches!(self.peek(), Some(' ' | '\t' | '\n' | '\r')) {
            self.position += 1;
        }
    }

    fn expect(&mut self, expected: char) -> Result<(), JsonError> {
        if self.peek() != Some(expected) {
            return Err(self.error(&format!("expected '{expected}'")));
        }
        self.position += 1;
        Ok(())
    }

    fn read_value(&mut self) -> Result<JsonValue, JsonError> {
        match self.peek() {
            Some('{') => self.read_nested(Reader::read_object),
            Some('[') => self.read_nested(Reader::read_array),
            Some('"') => Ok(JsonValue::String(self.read_string()?)),
            Some('t') => self.read_literal("true", JsonValue::Bool(true)),
            Some('f') => self.read_literal("false", JsonValue::Bool(false)),
            Some('n') => self.read_literal("null", JsonValue::Null),
            Some('-' | '0'..='9') => self.read_number(),
            Some(_) => Err(self.error("unexpected character")),
            None => Err(self.error("unexpected end of the text")),
        }
    }

    fn read_nested(
        &mut self,
        read: fn(&mut Reader) -> Result<JsonValue, JsonError>,
    ) -> Result<JsonValue, JsonError> {
        if self.depth >= MAX_JSON_DEPTH {
            return Err(self.error("nesting is too deep"));
        }
        self.depth += 1;
        let value = read(self);
        self.depth -= 1;
        value
    }

    fn read_literal(&mut self, word: &str, value: JsonValue) -> Result<JsonValue, JsonError> {
        for expected in word.chars() {
            self.expect(expected)?;
        }
        Ok(value)
    }

    fn read_array(&mut self) -> Result<JsonValue, JsonError> {
        self.expect('[')?;
        let mut items = Vec::new();
        self.skip_white_space();
        if self.peek() == Some(']') {
            self.position += 1;
            return Ok(JsonValue::Array(items));
        }
        loop {
            self.skip_white_space();
            items.push(self.read_value()?);
            self.skip_white_space();
            if self.peek() == Some(']') {
                self.position += 1;
                return Ok(JsonValue::Array(items));
            }
            self.expect(',')?;
        }
    }

    fn read_object(&mut self) -> Result<JsonValue, JsonError> {
        self.expect('{')?;
        let mut entries = ObjectEntries::default();
        self.skip_white_space();
        if self.peek() == Some('}') {
            self.position += 1;
            return Ok(entries.into_value());
        }
        loop {
            self.skip_white_space();
            if self.peek() != Some('"') {
                return Err(self.error("expected a quoted key"));
            }
            let key = self.read_string()?;
            self.skip_white_space();
            self.expect(':')?;
            self.skip_white_space();
            let value = self.read_value()?;
            entries.insert(key, value);
            self.skip_white_space();
            if self.peek() == Some('}') {
                self.position += 1;
                return Ok(entries.into_value());
            }
            self.expect(',')?;
        }
    }

    fn read_number(&mut self) -> Result<JsonValue, JsonError> {
        let start = self.position;
        if self.peek() == Some('-') {
            self.position += 1;
        }
        match self.peek() {
            Some('0') => self.position += 1,
            Some('1'..='9') => self.skip_digits(),
            _ => return Err(self.error("expected a digit")),
        }
        if self.peek() == Some('.') {
            self.position += 1;
            self.read_digits()?;
        }
        if matches!(self.peek(), Some('e' | 'E')) {
            self.position += 1;
            if matches!(self.peek(), Some('+' | '-')) {
                self.position += 1;
            }
            self.read_digits()?;
        }
        let text: String = self.chars[start..self.position].iter().collect();
        let number = text
            .parse::<f64>()
            .map_err(|_| self.error("invalid number"))?;
        Ok(JsonValue::Number(number))
    }

    fn read_digits(&mut self) -> Result<(), JsonError> {
        if !matches!(self.peek(), Some('0'..='9')) {
            return Err(self.error("expected a digit"));
        }
        self.skip_digits();
        Ok(())
    }

    fn skip_digits(&mut self) {
        while matches!(self.peek(), Some('0'..='9')) {
            self.position += 1;
        }
    }

    fn read_string(&mut self) -> Result<String, JsonError> {
        self.expect('"')?;
        let mut units: Vec<u16> = Vec::new();
        loop {
            let Some(ch) = self.peek() else {
                return Err(self.error("unterminated string"));
            };
            self.position += 1;
            match ch {
                '"' => return Ok(String::from_utf16_lossy(&units)),
                '\\' => self.read_escape(&mut units)?,
                control if (control as u32) < 0x20 => {
                    self.position -= 1;
                    return Err(self.error("control character in string"));
                }
                other => units.extend(other.encode_utf16(&mut [0; 2]).iter()),
            }
        }
    }

    // Collects UTF-16 units so that `😀` pairs join into one character.
    fn read_escape(&mut self, units: &mut Vec<u16>) -> Result<(), JsonError> {
        let Some(ch) = self.peek() else {
            return Err(self.error("unterminated string"));
        };
        self.position += 1;
        let unit = match ch {
            '"' => '"' as u16,
            '\\' => '\\' as u16,
            '/' => '/' as u16,
            'b' => 0x08,
            'f' => 0x0C,
            'n' => '\n' as u16,
            'r' => '\r' as u16,
            't' => '\t' as u16,
            'u' => self.read_hex_unit()?,
            _ => {
                self.position -= 1;
                return Err(self.error("invalid escape"));
            }
        };
        units.push(unit);
        Ok(())
    }

    fn read_hex_unit(&mut self) -> Result<u16, JsonError> {
        let end = self.position + HEX_DIGITS;
        let digits: String = self
            .chars
            .get(self.position..end)
            .ok_or_else(|| self.error("invalid unicode escape"))?
            .iter()
            .collect();
        let unit =
            u16::from_str_radix(&digits, 16).map_err(|_| self.error("invalid unicode escape"))?;
        if !digits.chars().all(|digit| digit.is_ascii_hexdigit()) {
            return Err(self.error("invalid unicode escape"));
        }
        self.position = end;
        Ok(unit)
    }
}
