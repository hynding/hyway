use std::collections::{BTreeMap, BTreeSet};

use crate::hyway::named_words::is_named_in;
use crate::hyway::{parsed_hyway, HywayError, HywayField, HywayItem};

const CHOICE: &str = "|";
const OPTIONS: &str = "*";
const STATE: &str = "$";
const LIST: &str = "list of ";
const TEXT: &str = "text";

/// What the names of a game stand for, as far as `hyway format` shortens a line by them.
#[derive(Debug, Default)]
pub struct Vocabulary {
    /// Every item's phrase and every field of the state: what a bare name may already mean.
    pub names: BTreeSet<String>,
    /// The fields of the options.
    pub options: BTreeSet<String>,
    /// The fields of the state that hold a list.
    pub lists: BTreeSet<String>,
    /// The words of every choice.
    pub words: BTreeSet<String>,
    /// The fields of each type, by its name.
    pub fields: BTreeMap<String, BTreeSet<String>>,
    /// The types of the state's fields.
    pub state_types: Vec<String>,
    /// Whether anything holds a text, which a word in quotes could then be.
    pub has_texts: bool,
}

fn fields_of<'i>(items: &'i [HywayItem], kind: &str) -> Vec<&'i HywayField> {
    let items = items.iter().filter(|item| item.kind == kind);
    items.flat_map(|item| &item.fields).collect()
}

fn names<'f>(fields: impl IntoIterator<Item = &'f HywayField>) -> BTreeSet<String> {
    fields.into_iter().map(|field| field.name.clone()).collect()
}

fn is_textual(item: &HywayItem) -> bool {
    let provided = item.provides.iter();
    let inputs = item.inputs.iter().map(|input| &input.type_name);
    let fields = item.fields.iter().filter(|_| item.kind != CHOICE);
    let fields = fields.map(|field| &field.type_name);
    let mut types = provided.chain(inputs).chain(fields);
    types.any(|type_name| is_named_in(type_name, TEXT))
}

fn items(files: &[String]) -> Result<Vec<HywayItem>, HywayError> {
    let mut items = Vec::new();
    for text in files {
        items.extend(parsed_hyway(text)?.items);
    }
    Ok(items)
}

/// The vocabulary of the game whose own files, all but its page, are `files`, and of the wrappings it
/// may call. Errs for a file that cannot be read.
pub fn vocabulary(files: &[String], wrappings: &[String]) -> Result<Vocabulary, HywayError> {
    let own = items(files)?;
    let wrapped = items(wrappings)?;
    let state = fields_of(&own, STATE);
    let lists = state.iter().copied();
    let lists = lists.filter(|field| field.type_name.starts_with(LIST));
    let every = || own.iter().chain(&wrapped);
    let mut named = names(state.iter().copied());
    named.extend(every().map(|item| item.phrase.clone()));
    let mut words = names(fields_of(&own, CHOICE));
    words.extend(names(fields_of(&wrapped, CHOICE)));
    Ok(Vocabulary {
        names: named,
        options: names(fields_of(&own, OPTIONS)),
        lists: names(lists),
        words,
        fields: every()
            .map(|item| (item.phrase.clone(), names(&item.fields)))
            .collect(),
        state_types: state.iter().map(|field| field.type_name.clone()).collect(),
        has_texts: own.iter().any(is_textual),
    })
}
