//! Lists of which each is made from the one before it and read nowhere else, so that one loop
//! makes the last of them, or answers what is asked about it.

use super::drawing::is_drawing;
use super::expressions::{inner_expressions, introduced_names, names_read_in};
use super::item_kinds::is_stateful;
use super::scope::Scope;
use crate::hyway::{HywayExpression, HywayQuantity, HywaySentence, HywaySentenceKind as Kind};
use HywayExpression as E;

/// What a list goes by that is handed back without a name that fits it.
const MADE: &str = "made";
const KEPT: &str = "kept";

/// What a stage does with each item.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StageKind {
    /// Makes an item of its own from it.
    Each,
    /// Keeps it when the condition holds.
    Those,
    /// Asks whether the condition holds.
    Search(HywayQuantity),
}

/// A list made item by item, one of the items a condition holds for, or a search for one of them.
#[derive(Debug, Clone, Copy)]
pub struct Stage<'s> {
    pub kind: StageKind,
    pub name: &'s str,
    pub list: &'s HywayExpression,
    /// The value it makes of each item, or the condition it asks.
    pub asked: &'s HywayExpression,
}

/// The stages one loop goes through item by item.
#[derive(Debug)]
pub struct Sift<'s> {
    pub stages: Vec<Stage<'s>>,
    /// What the last list goes by.
    pub name: &'s str,
    /// Whether the last list, or the answer, is handed back rather than named.
    pub is_given: bool,
}

/// What becomes of a sentence of a block.
#[derive(Debug)]
pub enum Sifted<'s> {
    /// It is written by itself.
    Apart,
    /// It is written, with the ones after it that it stands for, as one loop.
    Loop(Sift<'s>),
    /// The loop of a sentence before it stands for it too.
    Held,
}

/// A sentence that names a stage's list, or hands back what a stage gives.
#[derive(Debug, Clone, Copy)]
struct Making<'s> {
    /// The name it gives its list; `None` when it hands it back.
    name: Option<&'s str>,
    stage: Stage<'s>,
}

fn stage(value: &HywayExpression) -> Option<Stage<'_>> {
    let (kind, name, list, asked) = match value {
        E::Each { name, list, value } => (StageKind::Each, name, list, value),
        E::Those {
            name,
            list,
            condition,
        } => (StageKind::Those, name, list, condition),
        E::Search {
            quantity,
            name,
            list,
            condition,
        } => (StageKind::Search(*quantity), name, list, condition),
        _ => return None,
    };
    Some(Stage {
        kind,
        name,
        list,
        asked,
    })
}

/// The making of a sentence that names or hands back such a list, or hands back what a search
/// finds.
fn making<'s>(scope: &Scope, sentence: &'s HywaySentence) -> Option<Making<'s>> {
    if sentence.guard.is_some() {
        return None;
    }
    match &sentence.kind {
        Kind::Give(value) if !is_stateful(scope.item) => Some(Making {
            name: None,
            stage: stage(value)?,
        }),
        Kind::Let { name, value } => {
            let stage = stage(value)?;
            let is_list = !matches!(stage.kind, StageKind::Search(_));
            is_list.then_some(Making {
                name: Some(name),
                stage,
            })
        }
        _ => None,
    }
}

/// Every name the expression reads; what it calls goes by a name of its own in TypeScript.
fn names(expression: &HywayExpression) -> Vec<&str> {
    let own = match expression {
        E::Name(name) => Some(name.as_str()),
        _ => None,
    };
    let inner = inner_expressions(expression).into_iter();
    own.into_iter().chain(inner.flat_map(names)).collect()
}

/// Whether the stages may take turns item by item, each under the names it has in the hyway file.
fn is_one_loop(scope: &Scope, stages: &[Stage]) -> bool {
    let drawing = stages.iter().filter(|stage| is_drawing(scope, stage.asked));
    let is_searching = stages
        .iter()
        .any(|s| matches!(s.kind, StageKind::Search(_)));
    // A loop draws in the order the lists would only where one stage draws, and for every item.
    if drawing.count() > usize::from(!is_searching) {
        return false;
    }
    stages.iter().enumerate().all(|(index, stage)| {
        let read = names(stage.asked);
        let is_counting = index == 0 && matches!(stage.list, E::Range { .. });
        let is_hiding = index == 0 && names(stage.list).contains(&stage.name);
        // A name for the next stage's item must not hide one that this stage reads.
        let next = stages
            .get(index + 1)
            .filter(|_| stage.kind == StageKind::Each);
        (is_counting || read.contains(&stage.name))
            && !is_hiding
            && !next.is_some_and(|next| read.contains(&next.name))
    })
}

/// Whether a loop is worth it: two lists become one, or a run of numbers need not be listed.
fn is_saving(stages: &[Stage]) -> bool {
    match stages {
        [] => false,
        [only] => only.kind != StageKind::Each && matches!(only.list, E::Range { .. }),
        _ => true,
    }
}

/// The makings from the first sentence on of which each goes through the list the one before it
/// names.
fn chain<'s>(scope: &Scope, sentences: &'s [HywaySentence]) -> Vec<Making<'s>> {
    let read = names_read_in(&scope.item.sentences);
    let mut chain: Vec<Making> = Vec::new();
    for making in sentences
        .iter()
        .map_while(|sentence| making(scope, sentence))
    {
        if let Some(last) = chain.last().and_then(|last| last.name) {
            let is_next = matches!(making.stage.list, E::Name(name) if name == last);
            if !is_next || read.iter().filter(|name| **name == last).count() > 1 {
                break;
            }
        }
        chain.push(making);
        if making.name.is_none() {
            break;
        }
    }
    chain
}

/// What the last list goes by: its own name, or that of the one it holds the items of.
fn kept_name<'s>(chain: &[Making<'s>]) -> &'s str {
    let Some((last, before)) = chain.split_last() else {
        return "";
    };
    let before = before.last().and_then(|before| before.name);
    match (last.name, last.stage.kind) {
        (Some(name), _) => name,
        (None, StageKind::Those) => before.unwrap_or(KEPT),
        (None, StageKind::Each) => MADE,
        (None, StageKind::Search(_)) => "",
    }
}

/// Whether the item already has a name that a list without one would go by.
fn is_taken(scope: &Scope, name: &str) -> bool {
    let item = scope.item;
    let is_input = || item.inputs.iter().any(|input| input.name == name);
    [MADE, KEPT].contains(&name) && (introduced_names(&item.sentences).contains(name) || is_input())
}

/// The sentences of a block that are written as one loop, by the place of each.
pub fn sifted_lists<'s>(scope: &Scope, sentences: &'s [HywaySentence]) -> Vec<Sifted<'s>> {
    let mut sifted = Vec::with_capacity(sentences.len());
    while sifted.len() < sentences.len() {
        let chain = chain(scope, &sentences[sifted.len()..]);
        let sift = Sift {
            name: kept_name(&chain),
            is_given: chain.last().is_some_and(|last| last.name.is_none()),
            stages: chain.iter().map(|making| making.stage).collect(),
        };
        let is_named = !sift.is_given || !is_taken(scope, sift.name);
        if !is_named || !is_saving(&sift.stages) || !is_one_loop(scope, &sift.stages) {
            sifted.push(Sifted::Apart);
            continue;
        }
        let held = chain.len() - 1;
        sifted.push(Sifted::Loop(sift));
        sifted.extend((0..held).map(|_| Sifted::Held));
    }
    sifted
}
