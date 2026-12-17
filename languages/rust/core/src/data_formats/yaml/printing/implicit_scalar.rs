//! Text that some YAML reader (1.1 or 1.2) would load as something other than a string, so a
//! string with this text must be quoted. Mirrors js-yaml's dump schema; each matcher below is one
//! of the regular expressions in TypeScript's `isImplicitScalar`.

const NULLS: [&str; 5] = ["", "~", "null", "Null", "NULL"];
const BOOLEANS: [&str; 22] = [
    "true", "True", "TRUE", "false", "False", "FALSE", "y", "Y", "yes", "Yes", "YES", "n", "N",
    "no", "No", "NO", "on", "On", "ON", "off", "Off", "OFF",
];
const SPECIAL_FLOATS: [&str; 3] = ["inf", "Inf", "INF"];
const NOT_A_NUMBER: [&str; 3] = ["nan", "NaN", "NAN"];
const MERGE_KEY: &str = "<<";
const YEAR_DIGITS: usize = 4;

/// Whether `text` reads as null, a boolean, a number, a timestamp or a merge key in YAML 1.1 or 1.2.
pub(super) fn is_implicit_scalar(text: &str) -> bool {
    let matchers: [fn(&mut Scanner) -> bool; 6] = [
        is_integer,
        is_core_integer,
        is_yaml_11_float,
        is_core_float,
        is_date,
        is_timestamp,
    ];
    NULLS.contains(&text)
        || BOOLEANS.contains(&text)
        || text == MERGE_KEY
        || matchers.iter().any(|matcher| {
            let mut scanner = Scanner::new(text);
            matcher(&mut scanner) && scanner.is_at_end()
        })
}

// YAML 1.1 integers: binary, octal, hexadecimal, sexagesimal and decimal, with `_` separators.
fn is_integer(scanner: &mut Scanner) -> bool {
    scanner.eat_sign();
    let start = scanner.save();
    if scanner.eat_text("0b") {
        return scanner.eat_while(|ch| matches!(ch, '0' | '1' | '_')) > 0;
    }
    if scanner.eat_text("0x") {
        return scanner.eat_while(|ch| ch.is_ascii_hexdigit() || ch == '_') > 0;
    }
    if scanner.eat_char('0')
        && scanner.eat_while(|ch| matches!(ch, '0'..='7' | '_')) > 0
        && scanner.is_at_end()
    {
        return true;
    }
    scanner.restore(start);
    if scanner.eat_digit() {
        scanner.eat_while(is_digit_or_separator);
        if scanner.eat_sexagesimal_parts() {
            return true;
        }
    }
    scanner.restore(start);
    if scanner.eat_char('0') {
        return true;
    }
    if !scanner.eat_if(|ch| matches!(ch, '1'..='9')) {
        return false;
    }
    scanner.eat_while(is_digit_or_separator);
    true
}

// YAML 1.2 core integers.
fn is_core_integer(scanner: &mut Scanner) -> bool {
    if scanner.eat_text("0o") {
        return scanner.eat_while(|ch| matches!(ch, '0'..='7')) > 0;
    }
    if scanner.eat_text("0x") {
        return scanner.eat_while(|ch| ch.is_ascii_hexdigit()) > 0;
    }
    scanner.eat_sign();
    scanner.eat_while(|ch| ch.is_ascii_digit()) > 0
}

// YAML 1.1 floats: `1.5`, `.5e+3`, `1:30.5`, `.inf` and `.nan`.
fn is_yaml_11_float(scanner: &mut Scanner) -> bool {
    if is_special_float(scanner) {
        return true;
    }
    scanner.eat_sign();
    let start = scanner.save();
    if scanner.eat_digit() {
        scanner.eat_while(is_digit_or_separator);
        if scanner.eat_sexagesimal_parts() && scanner.eat_char('.') {
            scanner.eat_while(is_digit_or_separator);
            return true;
        }
        scanner.restore(start);
    }
    if scanner.eat_digit() {
        scanner.eat_while(is_digit_or_separator);
    }
    if !scanner.eat_char('.') {
        return false;
    }
    scanner.eat_while(is_digit_or_separator);
    if scanner.eat_if(|ch| ch == 'e' || ch == 'E') {
        return scanner.eat_sign() && scanner.eat_while(|ch| ch.is_ascii_digit()) > 0;
    }
    true
}

// YAML 1.2 core floats: `1`, `1.`, `.5`, `1e5`, `.inf` and `.nan`.
fn is_core_float(scanner: &mut Scanner) -> bool {
    if is_special_float(scanner) {
        return true;
    }
    scanner.eat_sign();
    if scanner.eat_while(|ch| ch.is_ascii_digit()) > 0 {
        if scanner.eat_char('.') {
            scanner.eat_while(|ch| ch.is_ascii_digit());
        }
    } else if !(scanner.eat_char('.') && scanner.eat_while(|ch| ch.is_ascii_digit()) > 0) {
        return false;
    }
    if scanner.eat_if(|ch| ch == 'e' || ch == 'E') {
        scanner.eat_sign();
        return scanner.eat_while(|ch| ch.is_ascii_digit()) > 0;
    }
    true
}

fn is_special_float(scanner: &mut Scanner) -> bool {
    let start = scanner.save();
    if scanner.eat_char('.') && NOT_A_NUMBER.iter().any(|word| scanner.eat_text(word)) {
        return true;
    }
    scanner.restore(start);
    scanner.eat_sign();
    if scanner.eat_char('.') && SPECIAL_FLOATS.iter().any(|word| scanner.eat_text(word)) {
        return true;
    }
    scanner.restore(start);
    false
}

// `2001-12-14`.
fn is_date(scanner: &mut Scanner) -> bool {
    scanner.eat_digits(YEAR_DIGITS, YEAR_DIGITS)
        && scanner.eat_char('-')
        && scanner.eat_digits(2, 2)
        && scanner.eat_char('-')
        && scanner.eat_digits(2, 2)
}

// `2001-12-14t21:59:43.10-05:00`, `2001-12-14 21:59:43.10 Z` and similar.
fn is_timestamp(scanner: &mut Scanner) -> bool {
    let is_date_and_time = scanner.eat_digits(YEAR_DIGITS, YEAR_DIGITS)
        && scanner.eat_char('-')
        && scanner.eat_digits(1, 2)
        && scanner.eat_char('-')
        && scanner.eat_digits(1, 2)
        && (scanner.eat_if(|ch| ch == 'T' || ch == 't')
            || scanner.eat_while(|ch| ch == ' ' || ch == '\t') > 0)
        && scanner.eat_digits(1, 2)
        && scanner.eat_char(':')
        && scanner.eat_digits(2, 2)
        && scanner.eat_char(':')
        && scanner.eat_digits(2, 2);
    if !is_date_and_time {
        return false;
    }
    if scanner.eat_char('.') {
        scanner.eat_while(|ch| ch.is_ascii_digit());
    }
    let before_zone = scanner.save();
    scanner.eat_while(|ch| ch == ' ' || ch == '\t');
    if scanner.eat_char('Z') {
        return true;
    }
    if !scanner.eat_sign() {
        scanner.restore(before_zone);
        return true;
    }
    scanner.eat_digits(1, 2) && (!scanner.eat_char(':') || scanner.eat_digits(2, 2))
}

fn is_digit_or_separator(ch: char) -> bool {
    ch.is_ascii_digit() || ch == '_'
}

/// Reads a short ASCII text from the start, one pattern element at a time.
struct Scanner {
    chars: Vec<char>,
    position: usize,
}

impl Scanner {
    fn new(text: &str) -> Self {
        Self {
            chars: text.chars().collect(),
            position: 0,
        }
    }

    fn is_at_end(&self) -> bool {
        self.position == self.chars.len()
    }

    fn save(&self) -> usize {
        self.position
    }

    fn restore(&mut self, position: usize) {
        self.position = position;
    }

    fn eat_if(&mut self, accepts: impl Fn(char) -> bool) -> bool {
        let is_accepted = self.chars.get(self.position).is_some_and(|&ch| accepts(ch));
        if is_accepted {
            self.position += 1;
        }
        is_accepted
    }

    fn eat_char(&mut self, expected: char) -> bool {
        self.eat_if(|ch| ch == expected)
    }

    fn eat_digit(&mut self) -> bool {
        self.eat_if(|ch| ch.is_ascii_digit())
    }

    /// Eats an optional `-` or `+`; whether there was one.
    fn eat_sign(&mut self) -> bool {
        self.eat_if(|ch| ch == '-' || ch == '+')
    }

    fn eat_text(&mut self, text: &str) -> bool {
        let start = self.position;
        if text.chars().all(|expected| self.eat_char(expected)) {
            return true;
        }
        self.position = start;
        false
    }

    /// Eats characters while `accepts` holds; how many.
    fn eat_while(&mut self, accepts: impl Fn(char) -> bool) -> usize {
        let start = self.position;
        while self.eat_if(&accepts) {}
        self.position - start
    }

    /// Eats `min..=max` digits, as many as there are.
    fn eat_digits(&mut self, min: usize, max: usize) -> bool {
        let start = self.position;
        while self.position - start < max && self.eat_digit() {}
        self.position - start >= min
    }

    /// Eats one or more `:ss` parts, where a two-digit part starts with 0 to 5.
    fn eat_sexagesimal_parts(&mut self) -> bool {
        let mut count = 0;
        while self.eat_char(':') {
            let start = self.position;
            let digits = self.eat_while(|ch| ch.is_ascii_digit());
            let is_part = digits == 1 || (digits == 2 && self.chars[start] <= '5');
            if !is_part {
                return false;
            }
            count += 1;
        }
        count > 0
    }
}
