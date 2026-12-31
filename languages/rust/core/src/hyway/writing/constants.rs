use super::item_kinds::is_constant;
use super::ordered_topics::ordered_topics;
use super::{refusal, Game, Written};
use crate::hyway::parsing::parsed_expression;
use crate::hyway::{type_names, HywayExpression, HywayItem, HywayPair};

/// A constant as every language writes it, before the words each declares it with.
#[derive(Debug)]
pub struct Constant<'g> {
    pub name: String,
    /// The number it stands for; "" for a table.
    pub value: &'g str,
    /// What each row of its table makes; none for a number.
    pub rows: Vec<HywayExpression>,
    pub type_name: &'g str,
    pub description: &'g [String],
    /// Whether callers of the game see it: those of the game file are, a topic keeps its own.
    pub is_public: bool,
}

/// The rows of a constant's table as new values of the type its list holds: the header names the
/// fields, and each cell says one. Fails for a row of more or fewer cells.
fn table_values(item: &HywayItem) -> Written<Vec<HywayExpression>> {
    let Some((header, rows)) = item.rows.split_first() else {
        return Ok(Vec::new());
    };
    let type_name = type_names::item(item.provides.as_deref().unwrap_or(""));
    let value = |cells: &Vec<String>| {
        if cells.len() != header.len() {
            let (row, phrase, count) = (cells.join(" | "), &item.phrase, header.len());
            return Err(refusal(format!(
                "hyway cannot write the row \"{row}\" of \"{phrase}\": it needs {count} cells"
            )));
        }
        let pairs = header.iter().zip(cells).map(|(name, cell)| HywayPair {
            name: name.clone(),
            value: parsed_expression(cell),
        });
        Ok(HywayExpression::Make {
            type_name: type_name.to_owned(),
            pairs: pairs.collect(),
        })
    };
    rows.iter().map(value).collect()
}

/// The constants a game hands to its callers, its steps among them, by the names it gives them.
pub fn public_constant_names(game: &Game) -> impl Iterator<Item = String> + '_ {
    let constants = game.file.items.iter().filter(|item| is_constant(item));
    constants.map(|item| game.map.naming.constant.name(&item.phrase))
}

/// The constants among a file's own `items`, which it keeps to itself.
pub fn own_constants<'g>(
    game: &Game,
    items: impl IntoIterator<Item = &'g HywayItem>,
) -> Written<Vec<Constant<'g>>> {
    let constants = items.into_iter().filter(|item| is_constant(item));
    let constants = constants.map(|item| {
        Ok(Constant {
            name: game.map.naming.constant.name(&item.phrase),
            value: item.value.as_deref().unwrap_or(""),
            rows: table_values(item)?,
            type_name: item.provides.as_deref().unwrap_or(""),
            description: &item.description,
            is_public: false,
        })
    });
    constants.collect()
}

/// The game's constants: those of its game file, then those of its topics in the layout's order.
pub fn constants(game: &Game) -> Written<Vec<Constant<'_>>> {
    let topics = ordered_topics(game)?;
    let mut constants = own_constants(game, &game.file.items)?;
    for constant in &mut constants {
        constant.is_public = true;
    }
    let own = topics.into_iter().flat_map(|topic| &topic.items);
    constants.extend(own_constants(game, own)?);
    Ok(constants)
}
