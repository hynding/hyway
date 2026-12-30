use crate::hyway::type_names;
use crate::hyway::writing::item_kinds::SHAPE;
use crate::hyway::writing::Game;

/// One number of a shape.
#[derive(Debug, Clone)]
pub struct ShapeNumber<'g> {
    /// The names of the fields that lead to it, outer ones first.
    pub path: Vec<&'g str>,
    /// The phrase of the shape whose field the last one is.
    pub owner: &'g str,
}

/// The numbers a shape is made of, field by field and those of an inner shape in its place; `None`
/// for any other type, and for a shape that holds anything but numbers.
pub fn shape_numbers<'g>(game: &'g Game, type_name: &'g str) -> Option<Vec<ShapeNumber<'g>>> {
    let item = game.items.get(type_name)?;
    if item.kind != SHAPE || item.fields.is_empty() {
        return None;
    }
    let mut numbers = Vec::new();
    for field in &item.fields {
        if type_names::is_number(&field.type_name) {
            numbers.push(ShapeNumber {
                path: vec![&field.name],
                owner: type_name,
            });
            continue;
        }
        for mut inner in shape_numbers(game, &field.type_name)? {
            inner.path.insert(0, &field.name);
            numbers.push(inner);
        }
    }
    Some(numbers)
}
