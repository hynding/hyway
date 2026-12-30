use super::own_type::ANY_TYPE;
use super::{
    bracketed, replaced_matches, replaced_word, top_level_parts, with_any_type, DeclaredInput,
    Dialect, Signature,
};
use crate::hyway::named_words::{is_word, named_rests};
use crate::hyway::{type_names, HywayField};
use crate::patterns::naming_conventions::camel_case;

const READONLY: &str = "readonly ";
/// The lists a function only goes through, whatever holds them.
const LIST_LIKES: [&str; 2] = ["ArrayLike<", "Iterable<"];
const LIST_MARK: &str = "[]";
/// What stands for any type where the function gives nothing of it back.
const UNKNOWN: &str = "unknown";
const ARROW: &str = "=>";

/// How TypeScript declares what `hyway/core` exports.
pub struct TypeScriptDialect;

type Replaced = Option<(usize, String)>;

/// A list-like type that `code` starts with (`Iterable<number>`), as a list.
fn plain_list(code: &str) -> Replaced {
    let mut starts = LIST_LIKES.iter();
    let start = starts.find(|start| code.starts_with(**start))?;
    let held = &code[start.len()..];
    let item = &held[..held.find(['<', '>'])?];
    let is_whole = !item.is_empty() && held[item.len()..].starts_with('>');
    is_whole.then(|| (start.len() + item.len() + 1, format!("{item}{LIST_MARK}")))
}

/// A list that `code` starts with whose item, one word or a list of one, stands in brackets it does
/// not need (`(number[])[]`).
fn unbracketed_list(code: &str) -> Replaced {
    let held = code.strip_prefix('(')?;
    let (item, after) = held.split_once(')')?;
    let word = item.trim_end_matches(LIST_MARK);
    let is_plain = !word.is_empty() && word.chars().all(is_word) && after.starts_with(LIST_MARK);
    let length = "()".len() + item.len() + LIST_MARK.len();
    is_plain.then(|| (length, format!("{item}{LIST_MARK}")))
}

fn plain_type(type_name: &str) -> String {
    let starts_word = |before: &str| !before.ends_with(is_word);
    let plain = replaced_matches(type_name, |before, rest| {
        let is_readonly = starts_word(before) && rest.starts_with(READONLY);
        is_readonly.then(|| (READONLY.len(), String::new()))
    });
    let plain = replaced_word(&plain, UNKNOWN, ANY_TYPE);
    let plain = replaced_matches(&plain, |before, rest| {
        plain_list(rest).filter(|_| starts_word(before))
    });
    replaced_matches(&plain, |_, rest| unbracketed_list(rest))
}

/// What the file gives the alias `type_name` for; `None` when it is not one of the file's.
fn aliased<'c>(type_name: &str, code: &'c str) -> Option<&'c str> {
    let is_one_word = !type_name.is_empty() && type_name.chars().all(is_word);
    let declaration = format!("type {type_name}");
    let after = code
        .match_indices(&declaration)
        .filter(|(start, _)| is_one_word && !code[..*start].ends_with(is_word))
        .find_map(|(start, _)| code[start + declaration.len()..].strip_prefix(" = "))?;
    after.split_once(';').map(|(meant, _)| meant)
}

/// The type that `type_name` stands for: the one an alias of the same file gives it, without brackets
/// around it all and, for a function, without its inputs' names.
fn meant_type(type_name: &str, code: &str) -> String {
    let meant = aliased(type_name, code).unwrap_or(type_name);
    let whole = bracketed(meant).filter(|held| held.rest.is_empty() && meant.starts_with('('));
    let bare = whole.map_or(meant, |held| held.inside);
    let parts = top_level_parts(bare, ARROW);
    let Some((taken, provides)) = parts.split_first().filter(|(_, rest)| !rest.is_empty()) else {
        return bare.to_owned();
    };
    let taken = bracketed(taken).map_or("", |taken| taken.inside);
    let inputs = top_level_parts(taken, ",").into_iter();
    let inputs = inputs.filter_map(|input| top_level_parts(input, ":").pop());
    let inputs = inputs.collect::<Vec<_>>().join(", ");
    format!("({inputs}) => {}", provides.join(" => "))
}

/// Whether a default says its input's type, a number, which strict TypeScript then leaves out.
fn is_number(value: &str) -> bool {
    let digits = value.strip_prefix('-').unwrap_or(value);
    let is_part = |c: char| c.is_ascii_digit() || ['.', '_'].contains(&c);
    digits.starts_with(|c: char| c.is_ascii_digit()) && digits.chars().all(is_part)
}

fn declared_input(text: &str, code: &str) -> DeclaredInput {
    let parts = top_level_parts(text, " = ");
    let value = parts.get(1).copied().unwrap_or("");
    let declared = top_level_parts(parts.first().copied().unwrap_or(""), ":");
    let name = declared.first().copied().unwrap_or("");
    let value_type = if is_number(value) { "number" } else { "" };
    let type_name = declared.get(1).copied().unwrap_or(value_type);
    DeclaredInput {
        name: (!name.starts_with('{')).then(|| name.to_owned()),
        type_name: meant_type(type_name, code),
    }
}

/// What follows the name of the function `name` where it is declared, and what ends its type.
fn declared_rest(code: &str, name: &str) -> Option<(String, &'static str)> {
    let constant = format!("export const {name}");
    let mut constants = named_rests(code, &constant);
    if let Some(rest) = constants.find_map(|rest| rest.strip_prefix(" = ")) {
        return Some((rest.to_owned(), ARROW));
    }
    let function = format!("export function {name}");
    let rest = named_rests(code, &function).next();
    rest.map(|rest| (rest.to_owned(), "{"))
}

impl Dialect for TypeScriptDialect {
    fn input_name(&self, name: &str, type_name: &str) -> String {
        let start = match type_names::rule(type_name) {
            None => "",
            Some((_, type_names::YES_OR_NO)) => "is ",
            Some(_) => "get ",
        };
        camel_case(&format!("{start}{name}"))
    }

    fn rule_type(&self, taken: &[String], provides: &str) -> String {
        format!("({}) => {provides}", taken.join(", "))
    }

    fn plain_input_type(&self, type_name: &str) -> String {
        plain_type(type_name)
    }

    fn field_text(&self, name: &str, type_name: &str) -> String {
        format!("{}: {type_name}", camel_case(name))
    }

    fn word_text(&self, word: &HywayField) -> String {
        camel_case(&word.name)
    }

    fn signature(&self, code: &str, name: &str) -> Option<Signature> {
        let (rest, end) = declared_rest(code, name)?;
        let generic = bracketed(&rest).filter(|_| rest.starts_with('<'));
        let any = generic.map(|generic| with_any_type(generic.rest, generic.inside));
        let taken = bracketed(any.as_deref().unwrap_or(&rest))?;
        let declared = taken.rest.strip_prefix(':')?;
        // The first of several ways to call a function has no body: its declaration ends in `;`.
        let first = *top_level_parts(declared, ";").first()?;
        let provides = *top_level_parts(first, end).first()?;
        let inputs = top_level_parts(taken.inside, ",").into_iter();
        let inputs = inputs.filter(|input| !input.is_empty());
        Some(Signature {
            inputs: inputs.map(|input| declared_input(input, code)).collect(),
            provides: plain_type(&meant_type(provides, code)),
        })
    }

    fn fields(&self, code: &str, name: &str) -> Option<Vec<String>> {
        let declaration = format!("export interface {name}");
        let mut rests = named_rests(code, &declaration);
        let body = rests.find_map(|rest| rest.strip_prefix(" {"))?;
        let (body, _) = body.split_once('}')?;
        let fields = body.split(';').map(|field| plain_type(field.trim()));
        Some(fields.filter(|field| !field.is_empty()).collect())
    }

    fn words(&self, code: &str, name: &str) -> Option<Vec<String>> {
        let declaration = format!("export type {name}");
        let mut rests = named_rests(code, &declaration);
        let words = rests.find_map(|rest| rest.strip_prefix(" = "))?;
        let (words, _) = words.split_once(';')?;
        let quoted = words.split('"').skip(1).step_by(2);
        Some(quoted.map(str::to_owned).collect())
    }
}
