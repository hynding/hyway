/// A stretch of code that is replaced: its length, and what is written for it.
type Match = (usize, String);

/// `code` with each stretch that `read` finds replaced, from left to right. `read` is asked at every
/// character with the code before it and the code from it on; what it has replaced is not read again.
pub fn replaced_matches<'c>(
    code: &'c str,
    read: impl Fn(&'c str, &'c str) -> Option<Match>,
) -> String {
    let mut written = String::with_capacity(code.len());
    let mut place = 0;
    while let Some(character) = code[place..].chars().next() {
        let (before, rest) = code.split_at(place);
        if let Some((length, replacement)) = read(before, rest) {
            written.push_str(&replacement);
            place += length;
        } else {
            written.push(character);
            place += character.len_utf8();
        }
    }
    written
}
