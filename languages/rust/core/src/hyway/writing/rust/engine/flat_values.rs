use super::{variant, Binding, FLAT};
use crate::hyway::type_names;
use crate::hyway::writing::item_kinds::{CHOICE, SHAPE};
use crate::hyway::writing::rust::number_types::converted;
use crate::hyway::writing::rust::{snake_name, LANGUAGE};
use crate::hyway::writing::steps::is_mentioned;
use crate::hyway::writing::Written;
use crate::hyway::HywayItem;

/// What a value inside another (of a list, or where one may be nothing) is called.
const EACH: &str = "each";
/// The function that pushes a list of shapes, each with the function handed to it.
const PUSH_EACH: &str = "push_each";
const PUSH_EACH_BLOCK: &str = "/// How many items there are, then each.
fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
flat.push(flat_usize(items.len()));
for each in items {
push(flat, *each);
}
}";
/// The number types `f64::from` does not take, each with the narrower one it is checked into first.
const NARROWED: [(&str, &str); 4] = [
    ("usize", "u32"),
    ("u64", "u32"),
    ("isize", "i32"),
    ("i64", "i32"),
];

/// A value to push.
#[derive(Debug, Clone, Default)]
pub struct FlatValue {
    pub type_name: String,
    /// The code that reads it.
    pub path: String,
    /// Whether that code is a borrow of it.
    pub is_borrowed: bool,
    /// The number type its numbers are kept in, where its field says so.
    pub kept: Option<String>,
    /// Whether it is a list that Rust keeps in a deque, which is no slice.
    pub is_deque: bool,
}

impl FlatValue {
    fn borrowed(&self) -> String {
        let borrow = if self.is_borrowed { "" } else { "&" };
        format!("{borrow}{}", self.path)
    }

    fn copied(&self) -> String {
        let read = if self.is_borrowed { "*" } else { "" };
        format!("{read}{}", self.path)
    }
}

/// The function that turns a `kept` number into one of a flat array.
fn number_reader(kept: &str) -> String {
    format!("flat_{kept}")
}

/// `value`, a `kept`, as a number of a flat array.
fn number(value: &str, kept: &str) -> String {
    if kept == FLAT {
        return value.to_owned();
    }
    let is_narrowed = NARROWED.iter().any(|(wide, _)| *wide == kept);
    if is_narrowed {
        format!("{}({value})", number_reader(kept))
    } else {
        format!("{FLAT}::from({value})")
    }
}

/// The place of a choice's word among its words.
fn place_block(binding: Binding, choice: &HywayItem) -> String {
    let name = binding.expressions.type_name(&choice.phrase);
    let words = choice.fields.iter().enumerate();
    let words = words.map(|(place, word)| format!("{name}::{} => {place}.0,", variant(word)));
    let words = words.collect::<Vec<_>>().join("\n");
    let function = snake_name(&choice.phrase);
    format!("fn {function}_place({EACH}: {name}) -> {FLAT} {{\nmatch {EACH} {{\n{words}\n}}\n}}")
}

fn shape_block(binding: Binding, shape: &HywayItem) -> String {
    let name = binding.expressions.type_name(&shape.phrase);
    let is_copied = binding.expressions.ownership.is_copied(&shape.phrase);
    let borrow = if is_copied { "" } else { "&" };
    let pushed = shape.fields.iter().flat_map(|field| {
        let value = FlatValue {
            type_name: field.type_name.clone(),
            path: format!("{EACH}.{}", snake_name(&field.name)),
            kept: field.keys.get(LANGUAGE).cloned(),
            ..FlatValue::default()
        };
        push_lines(binding, &value)
    });
    let pushed = pushed.collect::<Vec<_>>().join("\n");
    let function = snake_name(&shape.phrase);
    format!("fn push_{function}(flat: &mut Vec<{FLAT}>, {EACH}: {borrow}{name}) {{\n{pushed}\n}}")
}

/// The function that pushes a shape, or that gives the place of a choice's word.
pub fn type_block(binding: Binding, item: &HywayItem) -> String {
    if item.kind == CHOICE {
        place_block(binding, item)
    } else {
        shape_block(binding, item)
    }
}

/// 1 and the value, or 0 for nothing.
fn optional_lines(binding: Binding, value: &FlatValue) -> Vec<String> {
    let present = type_names::present(&value.type_name);
    let is_copied = binding.expressions.ownership.is_copied(present);
    let is_taken = !value.is_borrowed && is_copied;
    let taken = if is_taken {
        value.path.clone()
    } else {
        value.borrowed()
    };
    let inner = FlatValue {
        type_name: present.to_owned(),
        path: EACH.to_owned(),
        is_borrowed: !is_taken,
        ..value.clone()
    };
    let mut lines = vec![
        format!("if let Some({EACH}) = {taken} {{"),
        "flat.push(1.0);".to_owned(),
    ];
    lines.extend(push_lines(binding, &inner));
    lines.extend(["} else {", "flat.push(0.0);", "}"].map(str::to_owned));
    lines
}

/// How many items there are, then each.
fn list_lines(binding: Binding, value: &FlatValue) -> Vec<String> {
    let type_name = type_names::item(&value.type_name);
    let item = binding.game.items.get(type_name);
    let is_shape = item.is_some_and(|item| item.kind == SHAPE);
    let is_copied = binding.expressions.ownership.is_copied(type_name);
    let borrowed = value.borrowed();
    if is_shape && is_copied && !value.is_deque {
        let push = snake_name(type_name);
        return vec![format!("{PUSH_EACH}(flat, {borrowed}, push_{push});")];
    }
    let inner = FlatValue {
        type_name: type_name.to_owned(),
        path: EACH.to_owned(),
        is_borrowed: true,
        is_deque: false,
        ..value.clone()
    };
    let length = number(&format!("{}.len()", value.path), "usize");
    let mut lines = vec![
        format!("flat.push({length});"),
        format!("for {EACH} in {borrowed} {{"),
    ];
    lines.extend(push_lines(binding, &inner));
    lines.push("}".to_owned());
    lines
}

/// The statements that push a value, to the `&mut Vec` called `flat`.
pub fn push_lines(binding: Binding, value: &FlatValue) -> Vec<String> {
    let type_name = value.type_name.as_str();
    if type_names::is_optional(type_name) {
        return optional_lines(binding, value);
    }
    if type_names::is_list(type_name) {
        return list_lines(binding, value);
    }
    let copied = value.copied();
    if type_names::is_number(type_name) {
        let numbers = &binding.expressions.numbers;
        let kept = numbers.kept(type_name, value.kept.as_deref());
        return vec![format!("flat.push({});", number(&copied, &kept))];
    }
    if type_name == type_names::YES_OR_NO {
        return vec![format!("flat.push(f64::from(u8::from({copied})));")];
    }
    let name = snake_name(type_name);
    let item = binding.game.items.get(type_name);
    if item.is_some_and(|item| item.kind == CHOICE) {
        return vec![format!("flat.push({name}_place({copied}));")];
    }
    let pushed = if binding.expressions.ownership.is_copied(type_name) {
        copied
    } else {
        value.borrowed()
    };
    vec![format!("push_{name}(flat, {pushed});")]
}

/// What `code` calls by name: one function for each number type it turns into a flat array's own,
/// and the one that pushes a list of shapes.
pub fn shared_blocks(code: &str) -> Written<Vec<String>> {
    let is_pushing_each = is_mentioned(code, PUSH_EACH);
    let mut blocks = Vec::new();
    for (kept, narrowed) in NARROWED {
        let reader = number_reader(kept);
        let is_called = is_mentioned(code, &reader)
            || (is_pushing_each && is_mentioned(PUSH_EACH_BLOCK, &reader));
        if is_called {
            let checked = converted(EACH.to_owned(), kept, narrowed)?;
            blocks.push(format!(
                "fn {reader}({EACH}: {kept}) -> {FLAT} {{\n{FLAT}::from({checked})\n}}"
            ));
        }
    }
    if is_pushing_each {
        blocks.push(PUSH_EACH_BLOCK.to_owned());
    }
    Ok(blocks)
}
