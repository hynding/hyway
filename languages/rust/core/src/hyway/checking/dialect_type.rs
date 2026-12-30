use super::{own_type, CheckedLanguage};
use crate::hyway::maps::mapped_type;
use crate::hyway::type_names;

/// A type a wrapping presents, by the name the language gives it.
fn named_type(type_name: &str, checked: &CheckedLanguage) -> String {
    let item = checked.items.get(type_name);
    let wrapped = item.and_then(|item| item.wraps.get(checked.language.name()));
    wrapped.map_or_else(
        || checked.map.naming.type_name.name(type_name),
        |wrapped| {
            let written = wrapped.written_as.as_ref();
            written.unwrap_or(&wrapped.name).clone()
        },
    )
}

/// The hyway type as a library's function in the checked language declares it.
pub fn dialect_type(type_name: &str, checked: &CheckedLanguage) -> String {
    if let Some((taken, provides)) = type_names::rule(type_name) {
        let taken = taken.iter().map(|taken| dialect_type(taken, checked));
        let taken: Vec<String> = taken.collect();
        let provides = dialect_type(provides, checked);
        return checked.dialect.rule_type(&taken, &provides);
    }
    let inner = |inner: &str| dialect_type(inner, checked);
    mapped_type(type_name, &checked.map.types, &inner).unwrap_or_else(|| {
        if type_name.starts_with('<') {
            own_type(type_name)
        } else {
            named_type(type_name, checked)
        }
    })
}
