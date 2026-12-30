use std::borrow::Cow;

use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{
    type_names, HywayExpression, HywayField, HywaySentence, HywaySentenceKind, HywayStepLine,
    HywayStepLineKind as Line,
};
use HywayExpression as E;

/// Where a step's lines fix the type of one of its placeholders.
#[derive(Debug, Clone)]
pub enum PlaceholderSource<'s> {
    /// A `where ... written` line, which gives the type.
    Written(&'s str),
    /// An input of an item it is handed to.
    Input { phrase: &'s str, index: usize },
    /// A field it is put in, of the type `owner`, "" for the state.
    Field { owner: &'s str, name: &'s str },
    /// A value it is compared with.
    Like(&'s HywayExpression),
    /// A list with whose items it is compared, or that it is added to.
    LikeItem(Cow<'s, HywayExpression>),
    /// The end of a run of whole numbers.
    Count,
    /// The list an `each` goes through, whose items have a source of their own.
    Items(Box<Self>),
    /// A source that reads an item, called `name`, of a list a condition is asked about.
    Inner {
        name: &'s str,
        list: &'s HywayExpression,
        of: Box<Self>,
    },
}
use PlaceholderSource as Source;

/// Whether the expression is the name, or a number worked out from it, which is of its type.
fn is_named(expression: &HywayExpression, name: &str) -> bool {
    match expression {
        E::Math { left, right, .. } => is_named(left, name) || is_named(right, name),
        E::Name(other) => other == name,
        _ => false,
    }
}

/// The input of the item called `phrase` that the name is handed to, or one of a call inside.
fn in_inputs<'s>(phrase: &'s str, inputs: &'s [HywayExpression], name: &str) -> Option<Source<'s>> {
    if let Some(index) = inputs.iter().position(|input| is_named(input, name)) {
        return Some(Source::Input { phrase, index });
    }
    inputs.iter().find_map(|input| in_value(input, name))
}

/// The input of a call, or the field of a new value, that the name is handed to as it is.
fn in_value<'s>(value: &'s HywayExpression, name: &str) -> Option<Source<'s>> {
    match value {
        E::Call(call) => in_inputs(&call.phrase, &call.inputs, name),
        E::Make { type_name, pairs } => {
            let pair = pairs.iter().find(|pair| is_named(&pair.value, name))?;
            Some(Source::Field {
                owner: type_name,
                name: &pair.name,
            })
        }
        _ => None,
    }
}

fn in_sentence<'s>(sentence: &'s HywaySentence, name: &str) -> Option<Source<'s>> {
    match &sentence.kind {
        HywaySentenceKind::Do { phrase, inputs } => in_inputs(phrase, inputs, name),
        HywaySentenceKind::Let { value, .. } => in_value(value, name),
        // What is added is of the type of the list's items, or of the number it is added to.
        HywaySentenceKind::Add { value, field } if is_named(value, name) => {
            Some(Source::LikeItem(Cow::Owned(E::Name(field.clone()))))
        }
        HywaySentenceKind::Set { value, field } if is_named(value, name) => Some(Source::Field {
            owner: "",
            name: field,
        }),
        HywaySentenceKind::Add { value, .. } | HywaySentenceKind::Set { value, .. } => {
            in_value(value, name)
        }
        _ => None,
    }
}

fn in_each<'s>(
    (item, list, lines): (&str, &'s HywayExpression, &'s [HywayStepLine]),
    name: &str,
) -> Option<Source<'s>> {
    if is_named(list, name) {
        return placeholder_source(lines, item).map(|of| Source::Items(Box::new(of)));
    }
    let is_end =
        matches!(list, E::Range { from, to } if is_named(from, name) || is_named(to, name));
    if is_end {
        return Some(Source::Count);
    }
    placeholder_source(lines, name)
}

fn in_condition<'s>(condition: &'s HywayExpression, name: &str) -> Option<Source<'s>> {
    match condition {
        E::And(terms) | E::Or(terms) => terms.iter().find_map(|term| in_condition(term, name)),
        E::Not(value) => in_condition(value, name),
        // What a search asks of each item is worked out with the item at hand.
        E::Search {
            name: item,
            list,
            condition,
            ..
        } => in_condition(condition, name).map(|of| Source::Inner {
            name: item,
            list,
            of: Box::new(of),
        }),
        // Either side of an order is of the type of the other, and the right side of `is` of the
        // left's.
        E::Compare { left, right, .. } if !is_named(right, name) => {
            is_named(left, name).then_some(Source::Like(right))
        }
        E::Compare { left, right, .. } | E::Is { left, right } if is_named(right, name) => {
            Some(Source::Like(left))
        }
        E::Is { left, right } => in_value(left, name).or_else(|| in_value(right, name)),
        E::Call(_) => in_value(condition, name),
        E::Has { list, item } if is_named(item, name) => {
            Some(Source::LikeItem(Cow::Borrowed(list)))
        }
        _ => None,
    }
}

fn in_line<'s>(line: &'s HywayStepLine, name: &str) -> Option<Source<'s>> {
    match &line.kind {
        Line::Written {
            name: written,
            type_name,
            ..
        } => (written == name).then_some(Source::Written(type_name)),
        Line::Each {
            name: item,
            list,
            lines,
        } => in_each((item, list, lines), name),
        Line::Expect { condition, .. } => in_condition(condition, name),
        // The message is the text a scenario writes.
        Line::Refused { message, .. } if message == name => Some(Source::Written(type_names::TEXT)),
        Line::Refused { sentence, .. } | Line::Sentence(sentence) => in_sentence(sentence, name),
        _ => None,
    }
}

/// Where the lines of a step fix the type of the placeholder called `name`: the first line that
/// says it or uses the name where one type is expected. `None` when no line does.
pub fn placeholder_source<'s>(
    lines: impl IntoIterator<Item = &'s HywayStepLine>,
    name: &str,
) -> Option<PlaceholderSource<'s>> {
    lines.into_iter().find_map(|line| in_line(line, name))
}

/// The type of the field called `name`; "" when there is none.
fn field_type(fields: &[HywayField], name: &str) -> String {
    let field = fields.iter().find(|field| field.name == name);
    field.map_or_else(String::new, |field| field.type_name.clone())
}

impl Source<'_> {
    /// The hyway type the source gives a placeholder; "" where it is not known.
    pub fn type_name(&self, scope: &Scope) -> Written {
        let items = &scope.game.items;
        Ok(match self {
            Self::Written(type_name) => (*type_name).to_owned(),
            Self::Input { phrase, index } => {
                let input = items.get(phrase).and_then(|item| item.inputs.get(*index));
                input.map_or_else(String::new, |input| input.type_name.clone())
            }
            Self::Field { owner: "", name } => field_type(&scope.game.state.fields, name),
            Self::Field { owner, name } => {
                let owner = items.get(owner);
                owner.map_or_else(String::new, |owner| field_type(&owner.fields, name))
            }
            Self::Like(expression) => type_of(scope, expression)?,
            Self::LikeItem(list) => type_names::item(&type_of(scope, list)?).to_owned(),
            Self::Count => type_names::COUNT.to_owned(),
            Self::Items(of) => type_names::list(&of.type_name(scope)?),
            Self::Inner { name, list, of } => {
                let list_type = type_of(scope, list)?;
                let item = (*name).to_owned();
                let item = (item, type_names::item(&list_type).to_owned());
                scope.with_locals(&[item], || of.type_name(scope))?
            }
        })
    }

    /// Whether the placeholder is held against a value, or against the items of a list.
    pub fn is_like(&self) -> bool {
        matches!(self, Self::Like(_) | Self::LikeItem(_))
    }
}
