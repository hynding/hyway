use super::world_reading::is_reading_world;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{
    HywayExpression, HywaySentence, HywaySentenceKind, HywayStep, HywayStepLine,
    HywayStepLineKind as Line,
};

/// A name a step's `let` keeps in the world for the steps after it.
#[derive(Debug, Clone)]
pub struct KeptName {
    pub name: String,
    pub type_name: String,
    /// The phrase its value is a call of; "" when it is not a call.
    pub phrase: String,
}

/// The name a `let` keeps, which the scope takes for the lines after it.
fn kept(scope: &Scope, sentence: &HywaySentence) -> Written<Option<KeptName>> {
    let HywaySentenceKind::Let { name, value } = &sentence.kind else {
        return Ok(None);
    };
    let type_name = type_of(scope, value)?;
    scope.set_local(name, &type_name);
    let phrase = match value {
        HywayExpression::Call(call) => call.phrase.clone(),
        _ => String::new(),
    };
    Ok(Some(KeptName {
        name: name.clone(),
        type_name,
        phrase,
    }))
}

/// The names the lines keep, in order.
fn kept_in_lines(scope: &Scope, lines: &[HywayStepLine]) -> Written<Vec<KeptName>> {
    let mut names = Vec::new();
    for line in lines {
        match &line.kind {
            Line::Each { lines, .. } => names.extend(kept_in_lines(scope, lines)?),
            Line::Table { name, type_name } => scope.set_local(name, type_name),
            Line::Sentence(sentence) => names.extend(kept(scope, sentence)?),
            _ => {}
        }
    }
    Ok(names)
}

/// The names a step keeps. The name of its table is gone after it.
fn kept_in_step(scope: &Scope, step: &HywayStep) -> Written<Vec<KeptName>> {
    let names = kept_in_lines(scope, &step.lines)?;
    for line in &step.lines {
        if let Line::Table { name, .. } = &line.kind {
            scope.remove_local(name);
        }
    }
    Ok(names)
}

/// The names the steps keep in the world, each once, in the order the steps first introduce them
/// with `let`. A name no other step reads is a variable of its own step. `scope` is that of the
/// game's steps.
pub fn kept_names(scope: &Scope, steps: &[HywayStep]) -> Written<Vec<KeptName>> {
    let mut names: Vec<KeptName> = Vec::new();
    for step in steps {
        for kept in kept_in_step(scope, step)? {
            if !names.iter().any(|other| other.name == kept.name) {
                names.push(kept);
            }
        }
    }
    names.retain(|kept| steps.iter().any(|step| is_reading_world(step, &kept.name)));
    Ok(names)
}
