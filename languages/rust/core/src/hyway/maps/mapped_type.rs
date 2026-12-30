use std::collections::BTreeMap;

use super::filled_template;
use crate::hyway::type_names;

const ITEM: &str = "{item}";

/// A list of items of the type `item`, in parentheses where words follow a type of several.
fn list_type(template: &str, item: &str) -> String {
    if template.starts_with(ITEM) && item.contains(' ') {
        filled_template(template, &[("item", &format!("({item})"))])
    } else {
        filled_template(template, &[("item", item)])
    }
}

/// What a map's `types` call one of hyway's own types: a number, `yes or no`, `text`, a list or
/// something that may be nothing. `type_name` names the type inside those two. `None` for any
/// other type.
pub fn mapped_type(
    type_name: &str,
    types: &BTreeMap<String, String>,
    inner_name: &dyn Fn(&str) -> String,
) -> Option<String> {
    if type_names::is_optional(type_name) {
        let present = inner_name(type_names::present(type_name));
        return Some(filled_template(
            &types["{type} or nothing"],
            &[("type", &present)],
        ));
    }
    if type_names::is_list(type_name) {
        let item = inner_name(type_names::item(type_name));
        return Some(list_type(&types["list of {item}"], &item));
    }
    types.get(type_name).cloned()
}
