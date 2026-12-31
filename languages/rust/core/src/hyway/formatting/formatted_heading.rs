use super::{formatted_type, kind_symbol};
use crate::hyway::parsing::{plain_captures, Part};
use Part::{Is, Longest, LongestWithout, OneOf};

const PRIVATE_MARK: &str = "~";
const PRIVATE_WORD: &str = "private ";

/// A heading with its kind's symbol; `None` when it has no kind.
fn item_heading(text: &str) -> Option<String> {
    let [phrase, said] = plain_captures(&[Longest, Is(" ("), LongestWithout("()"), Is(")")], text)?;
    let mut marks = [PRIVATE_MARK, PRIVATE_WORD].iter();
    let private = marks.find_map(|mark| said.strip_prefix(mark));
    let symbol = kind_symbol(private.unwrap_or(said).trim_start_matches(' '))?;
    let mark = private.map_or("", |_| PRIVATE_MARK);
    Some(format!("{phrase} ({mark}{symbol})"))
}

/// A heading with its kind's symbol for the kind's word, with stars on the type of a table, and with
/// today's name for a section that was called something else.
pub fn formatted_heading(text: &str) -> String {
    if let Some([table, list, type_name]) =
        plain_captures(&[Longest, Is(" = "), OneOf(&["list of "]), Longest], text)
    {
        return format!(
            "{table} = {}",
            formatted_type(&format!("{list}{type_name}"))
        );
    }
    let earlier = if text == "Sentences" { "Steps" } else { text };
    item_heading(text).unwrap_or_else(|| earlier.to_owned())
}
