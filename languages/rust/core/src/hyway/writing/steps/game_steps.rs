use super::kept_names::kept_names;
use super::placeholder_source::placeholder_source;
use super::sentence_parts::introduced_names;
use super::written_form::written_patterns;
use super::{KeptName, Placeholder, PlaceholderUse, EVENTS};
use crate::hyway::writing::item_kinds::TRANSITION;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::{found, Game, Written};
use crate::hyway::{
    type_names, HywayExpression, HywayItem, HywayStep, HywayStepLine, HywayStepLineKind,
};

/// The steps of a game, with what is worked out once for all of them.
#[derive(Debug)]
pub struct GameSteps<'g> {
    pub game: &'g Game,
    /// The names the steps keep in the world.
    pub kept: Vec<KeptName>,
    /// How the steps say one value of a type is written in a scenario (`x,y` for a grid point), by
    /// type, in the order they first say it.
    pub patterns: Vec<(String, String)>,
    /// A step as an item: one that takes nothing and may change the state.
    item: HywayItem,
}

/// What a writer needs to write one step: the step, its placeholders in the order of its sentence,
/// and the scope its lines are written in, where the placeholders, the last transition's events and
/// the names the steps keep are names a sentence introduced.
#[derive(Debug)]
pub struct StepPlan<'s> {
    pub step: &'s HywayStep,
    pub placeholders: Vec<Placeholder<'s>>,
    pub scope: Scope<'s>,
}

/// Tells the scope what the world holds beside the game: the options, whether or not the state has
/// them, and the last events.
fn hold_world(scope: &Scope) {
    let options = &scope.game.options.phrase;
    scope.set_local(options, options);
    if let Some(events) = scope.game.events() {
        scope.set_local(EVENTS, &type_names::list(&events.phrase));
    }
}

fn placeholder<'s>(scope: &Scope, step: &'s HywayStep, name: &'s str) -> Written<Placeholder<'s>> {
    let source = found(placeholder_source(&step.lines, name), || {
        format!("the type of \"{name}\" in the step \"{}\"", step.sentence)
    })?;
    let type_name = source.type_name(scope)?;
    // A number compared with one that may be nothing is still a number.
    let present = type_names::present(&type_name);
    if type_names::is_number(present) || present == type_names::TEXT {
        return Ok(Placeholder {
            name,
            type_name: present.to_owned(),
            source,
            taken: PlaceholderUse::Plain,
        });
    }
    // A `where ... written` line gives the type; whether the text is read is up to the other lines.
    let is_use = |line: &&HywayStepLine| !matches!(line.kind, HywayStepLineKind::Written { .. });
    let used = placeholder_source(step.lines.iter().filter(is_use), name);
    let is_compared = used.is_some_and(|used| used.is_like());
    Ok(Placeholder {
        name,
        type_name,
        source,
        taken: if is_compared {
            PlaceholderUse::Compared
        } else {
            PlaceholderUse::Read
        },
    })
}

impl<'g> GameSteps<'g> {
    /// Fails for a value a step keeps that the game does not know.
    pub fn new(game: &'g Game) -> Written<Self> {
        let scope = Scope::of_game(game);
        hold_world(&scope);
        Ok(Self {
            game,
            kept: kept_names(&scope, &game.file.steps)?,
            patterns: written_patterns(&game.file.steps),
            item: HywayItem {
                kind: TRANSITION.to_owned(),
                ..HywayItem::default()
            },
        })
    }

    /// How one step of the game is written: its placeholders with their types, and the scope of its
    /// lines. Fails when no line of the step fixes a placeholder's type.
    pub fn plan<'s>(&'s self, step: &'s HywayStep) -> Written<StepPlan<'s>> {
        let scope = Scope::new(self.game, &self.item);
        hold_world(&scope);
        for kept in &self.kept {
            if scope.local(&kept.name).is_none() {
                scope.set_local(&kept.name, &kept.type_name);
            }
        }
        let names = introduced_names(&step.sentence).into_iter();
        let placeholders: Written<Vec<_>> =
            names.map(|name| placeholder(&scope, step, name)).collect();
        let placeholders = placeholders?;
        for placeholder in &placeholders {
            let is_text = placeholder.taken == PlaceholderUse::Compared;
            let held = if is_text {
                type_names::TEXT
            } else {
                &placeholder.type_name
            };
            scope.set_local(placeholder.name, held);
        }
        Ok(StepPlan {
            step,
            placeholders,
            scope,
        })
    }

    /// The name of the steps called `name`, when they keep it in the world.
    pub fn kept_name(&self, name: &str) -> Option<&KeptName> {
        self.kept.iter().find(|kept| kept.name == name)
    }
}

impl StepPlan<'_> {
    /// The placeholder `value` is, when it is one.
    pub fn placeholder(&self, value: &HywayExpression) -> Option<&Placeholder<'_>> {
        let HywayExpression::Name(name) = value else {
            return None;
        };
        self.placeholders.iter().find(|other| other.name == name)
    }

    /// Whether `value` is a placeholder the step compares a value with as a scenario writes it.
    pub fn is_compared(&self, value: &HywayExpression) -> bool {
        self.placeholder(value)
            .is_some_and(|placeholder| placeholder.taken == PlaceholderUse::Compared)
    }
}
