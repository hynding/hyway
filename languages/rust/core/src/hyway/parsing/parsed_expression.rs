use super::captures::{captures, Part};
use super::comparison_sides::{comparison_sides, Comparator};
use super::list_expression::{carried_form, first_event_form, list_part_form, named_item_form};
use super::number_expression::{long_form, number_form, plain_value, rounded_form};
use super::{and_terms, grouped, masked, parsed_pairs, parts, sides, text_parts, word_start};
use crate::hyway::{HywayCall, HywayExpression};
use Part::{Before, Is, Longest, LongestWithout, OneOf, Quoted, Shortest};

/// The forms an expression may take, loosest first: the first that reads a text is its reading.
const FORMS: [fn(&str) -> Option<HywayExpression>; 14] = [
    quoted_text,
    choice,
    named_item_form,
    made_value,
    changed_value,
    condition,
    list_part_form,
    carried_form,
    first_event_form,
    rounded_form,
    long_form,
    number_form,
    plain_value,
    playing,
];

/// Reads `text` as the part of an expression that holds others.
pub fn boxed(text: &str) -> Box<HywayExpression> {
    Box::new(parsed_expression(text))
}

/// A call of `phrase` with the values `inputs` say.
pub fn call(phrase: &str, inputs: &[&str]) -> HywayExpression {
    HywayExpression::Call(HywayCall {
        phrase: phrase.to_owned(),
        inputs: inputs
            .iter()
            .map(|input| parsed_expression(input))
            .collect(),
        rules: Vec::new(),
    })
}

/// Reads `"a text"`, whose braces hold expressions.
fn quoted_text(text: &str) -> Option<HywayExpression> {
    let [words] = captures(&[Is("\""), Quoted, Is("\"")], text)?;
    Some(HywayExpression::Text(text_parts(words)))
}

/// Reads `a when c, otherwise b`.
fn choice(text: &str) -> Option<HywayExpression> {
    let pattern = [Longest, Is(" when "), Longest, Is(", otherwise "), Longest];
    let [chosen, condition, otherwise] = captures(&pattern, text)?;
    Some(HywayExpression::Choose {
        condition: boxed(condition),
        chosen: boxed(chosen),
        otherwise: boxed(otherwise),
    })
}

/// Reads `a type with pairs`, and a call handed one: `phrase of a type with pairs`.
fn made_value(text: &str) -> Option<HywayExpression> {
    const ARTICLE: Part = OneOf(&["a ", "an "]);
    const PAIRS: [Part; 4] = [ARTICLE, Shortest, Is(" with "), Longest];
    if let Some([_, type_name, pairs]) = captures(&PAIRS, text) {
        return Some(HywayExpression::Make {
            type_name: type_name.to_owned(),
            pairs: parsed_pairs(pairs),
        });
    }
    let [phrase, made] = captures(&[Before(&[" of ", " with "]), Is(" of "), Longest], text)?;
    captures::<3>(&PAIRS, made)?;
    Some(call(phrase, &[made]))
}

/// Reads `value with pairs`, a value with some of its fields changed, unless it compares something
/// with one (`piece is a grid point with x, y`).
fn changed_value(text: &str) -> Option<HywayExpression> {
    let [value, pairs] = captures(&[Shortest, Is(" with "), Longest], text)?;
    if comparison_sides(value).is_some() {
        return None;
    }
    Some(HywayExpression::With {
        value: boxed(value),
        pairs: parsed_pairs(pairs),
    })
}

/// Reads `is`, `is not`, `has` and the orders (`<`).
fn comparison(text: &str) -> Option<HywayExpression> {
    let sides = comparison_sides(text)?;
    let (left, right) = (boxed(sides.left), boxed(sides.right));
    Some(match sides.comparator {
        Comparator::Is => HywayExpression::Is { left, right },
        Comparator::IsNot => HywayExpression::Not(Box::new(HywayExpression::Is { left, right })),
        Comparator::Has => HywayExpression::Has {
            list: left,
            item: right,
        },
        Comparator::Order(operator) => HywayExpression::Compare {
            operator,
            left,
            right,
        },
    })
}

/// The parts `split` makes of a condition, when there are several. An `any` or `every` runs to the
/// end of the text, so what joins the conditions after its `where` parts nothing.
fn joined_terms(text: &str, split: fn(&str) -> Vec<String>) -> Option<Vec<HywayExpression>> {
    let read = masked(text);
    let start = ["any _", "every _"]
        .iter()
        .filter_map(|words| word_start(&read, words))
        .min()
        .unwrap_or(text.len());
    let mut terms = split(&text[..start]);
    if let Some(last) = terms.last_mut() {
        last.push_str(&text[start..]);
    }
    (terms.len() > 1).then(|| terms.iter().map(|term| parsed_expression(term)).collect())
}

/// Reads `or`, `and`, `not` and the comparisons, in that order.
fn condition(text: &str) -> Option<HywayExpression> {
    let choices = |whole: &str| {
        parts(whole, " or ")
            .into_iter()
            .map(ToOwned::to_owned)
            .collect()
    };
    if let Some(terms) = joined_terms(text, choices) {
        return Some(HywayExpression::Or(terms));
    }
    if let Some(terms) = joined_terms(text, and_terms) {
        return Some(HywayExpression::And(terms));
    }
    if let Some(refused) = text.strip_prefix("not ") {
        return Some(HywayExpression::Not(boxed(refused)));
    }
    comparison(text)
}

/// Reads `length of pose in picture`.
fn playing(text: &str) -> Option<HywayExpression> {
    let picture = LongestWithout("_\"");
    let [pose, picture] = captures(&[Is("length of "), Longest, Is(" in "), picture], text)?;
    Some(HywayExpression::Playing {
        pose: boxed(pose),
        picture: picture.to_owned(),
    })
}

/// Reads an expression. A text in quotes is one whatever it says. What stands in parentheses is read
/// on its own, and the text around it as though it were one word there. `when ..., otherwise` binds
/// loosest, then `those ... where`, `any ... where`, `every ... where`, `each ... as` and
/// `a type with`, then `value with`, then `or`, `and` and `not`, then the comparisons, then
/// `followed by` and `without its`, then `of each ... in` and `first ... in`, then
/// `to ... places` and `nearest whole of`, then a call with several inputs and `smaller of`, then
/// `up to`, sums, products and a negation, and tightest a call's or a field's `of`.
pub fn parsed_expression(text: &str) -> HywayExpression {
    if let Some(inner) = grouped(text) {
        return parsed_expression(inner);
    }
    FORMS
        .iter()
        .find_map(|form| form(text))
        .unwrap_or_else(|| match sides(text, " of ") {
            Some((phrase, inputs)) => call(phrase, &parts(inputs, ", ")),
            None => HywayExpression::Name(text.trim().to_owned()),
        })
}
