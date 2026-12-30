use super::function_problems::is_borrow;
use super::{
    bracketed, replaced_matches, replaced_word, top_level_parts, with_any_type, DeclaredInput,
    Dialect, Signature,
};
use crate::hyway::named_words::{is_word, named_rests};
use crate::hyway::{type_names, HywayField};
use crate::patterns::naming_conventions::pascal_case;

const LANGUAGE: &str = "rust";
/// The type of the injected random, and what an input of it is called: Rust's generators are `Rng`s.
const RANDOM: (&str, &str) = ("random", "rng");
const DEQUE: &str = "VecDeque<";
/// The two traits of a function that changes something, or runs once, when it is called.
const FUNCTION_TRAITS: [&str; 2] = ["FnMut", "FnOnce"];

/// How Rust declares what `hyway-core` exports.
pub struct RustDialect;

fn snake_case(phrase: &str) -> String {
    phrase.replace(' ', "_")
}

/// How long the lifetime is that `code` starts with, and the space after it (`'a `).
fn lifetime_length(code: &str) -> Option<usize> {
    let name = code.strip_prefix('\'')?;
    let rest = name.trim_start_matches(is_word);
    let is_named = rest.len() < name.len() && rest.starts_with(' ');
    is_named.then(|| code.len() - rest.len() + 1)
}

fn declared_input(text: &str) -> DeclaredInput {
    let parts = top_level_parts(text, ": ");
    let name = parts.first().copied().unwrap_or("");
    let name = name.strip_prefix("mut ").unwrap_or(name);
    DeclaredInput {
        name: Some(name.to_owned()),
        type_name: parts.get(1).copied().unwrap_or("").to_owned(),
    }
}

/// The parts between the braces that follow `declaration` (`pub struct Name`).
fn held_parts(code: &str, declaration: &str) -> Option<Vec<String>> {
    let mut rests = named_rests(code, declaration);
    let body =
        rests.find_map(|rest| rest.strip_prefix(' ').filter(|body| body.starts_with('{')))?;
    let inside = bracketed(body).map_or("", |body| body.inside);
    let parts = top_level_parts(inside, ",").into_iter();
    let parts = parts.filter(|part| !part.is_empty());
    Some(parts.map(str::to_owned).collect())
}

impl Dialect for RustDialect {
    fn input_name(&self, name: &str, type_name: &str) -> String {
        if type_name == RANDOM.0 {
            return RANDOM.1.to_owned();
        }
        let rule = type_names::rule(type_name);
        let is_question = rule.is_some_and(|(_, provides)| provides == type_names::YES_OR_NO);
        let start = if is_question { "is_" } else { "" };
        format!("{start}{}", snake_case(name))
    }

    fn rule_type(&self, taken: &[String], provides: &str) -> String {
        format!("impl Fn({}) -> {provides}", taken.join(", "))
    }

    fn plain_input_type(&self, type_name: &str) -> String {
        let start = usize::from(is_borrow(type_name));
        let owned = &type_name[start..];
        let slice = owned.strip_prefix('[');
        let slice = slice.and_then(|slice| slice.strip_suffix(']'));
        let mut plain = slice.map_or_else(|| owned.to_owned(), |item| format!("Vec<{item}>"));
        if let Some(items) = plain.strip_prefix(DEQUE) {
            plain = format!("Vec<{items}");
        }
        for name in FUNCTION_TRAITS {
            plain = replaced_word(&plain, name, "Fn");
        }
        plain
    }

    fn field_text(&self, name: &str, type_name: &str) -> String {
        format!("{}: {type_name}", snake_case(name))
    }

    fn word_text(&self, word: &HywayField) -> String {
        let own = word.keys.get(LANGUAGE).cloned();
        own.unwrap_or_else(|| pascal_case(&word.name))
    }

    fn signature(&self, code: &str, name: &str) -> Option<Signature> {
        let declaration = format!("pub fn {name}");
        let rest = named_rests(code, &declaration).next()?;
        let rest = replaced_matches(rest, |_, rest| {
            Some((lifetime_length(rest)?, String::new()))
        });
        let generic = bracketed(&rest).filter(|_| rest.starts_with('<'));
        let any = generic.map(|generic| with_any_type(generic.rest, generic.inside));
        let taken = bracketed(any.as_deref().unwrap_or(&rest))?;
        let declared = *top_level_parts(taken.rest, "{").first()?;
        let provides = declared.strip_prefix("-> ").unwrap_or(declared);
        let provides = *top_level_parts(provides, " where ").first()?;
        let inputs = top_level_parts(taken.inside, ",").into_iter();
        let inputs = inputs.filter(|input| !input.is_empty());
        Some(Signature {
            inputs: inputs.map(declared_input).collect(),
            provides: provides.to_owned(),
        })
    }

    fn fields(&self, code: &str, name: &str) -> Option<Vec<String>> {
        let mut fields = held_parts(code, &format!("pub struct {name}"))?;
        for field in &mut fields {
            if let Some(public) = field.strip_prefix("pub ") {
                *field = public.to_owned();
            }
        }
        Some(fields)
    }

    fn words(&self, code: &str, name: &str) -> Option<Vec<String>> {
        held_parts(code, &format!("pub enum {name}"))
    }
}
