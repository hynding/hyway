use super::{dialect_type, CheckedLanguage};
use crate::hyway::{HywayExport, HywayItem};

const CHOICE: &str = "|";
const SEPARATOR: &str = ", ";

/// What the wrapping's type holds, as its language declares it: the words of a choice, else its
/// fields.
fn members(item: &HywayItem, checked: &CheckedLanguage) -> Vec<String> {
    let CheckedLanguage {
        dialect, language, ..
    } = checked;
    let fields = item.fields.iter().map(|field| {
        if item.kind == CHOICE {
            return dialect.word_text(field);
        }
        let own = field.keys.get(language.name()).cloned();
        let type_name = own.unwrap_or_else(|| dialect_type(&field.type_name, checked));
        dialect.field_text(&field.name, &type_name)
    });
    fields.collect()
}

/// Where a wrapped type and its declaration in `code` part ways: its fields or its words, in order. A
/// type whose wrapping lists none, such as a trait, only has to be there.
pub fn type_problems(
    (item, wrapped): (&HywayItem, &HywayExport),
    checked: &CheckedLanguage,
    code: &str,
) -> Option<String> {
    let name = &wrapped.name;
    if item.fields.is_empty() {
        return None;
    }
    let (declared, held) = if item.kind == CHOICE {
        (checked.dialect.words(code, name), "words")
    } else {
        (checked.dialect.fields(code, name), "fields")
    };
    let Some(declared) = declared else {
        return Some(format!("{name} is not declared as a type with {held}"));
    };
    let expected = members(item, checked).join(SEPARATOR);
    let actual = declared.join(SEPARATOR);
    (actual != expected).then(|| format!("{name} holds {actual}, not {expected}"))
}
