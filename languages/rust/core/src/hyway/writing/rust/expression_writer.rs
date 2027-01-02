use std::collections::{BTreeMap, BTreeSet};

use super::number_types::{converted, is_fractional, is_whole};
use super::{
    flowing_names, is_collected, snake_name, uncollected, variant, Numbers, Ownership, DEQUE,
    LANGUAGE,
};
use crate::hyway::maps::{mapped_item_name, mapped_type};
use crate::hyway::writing::choice_word::choice_word;
use crate::hyway::writing::item_kinds::is_constant;
use crate::hyway::writing::kept_parts::kept_parts;
use crate::hyway::writing::local_words::local_words;
use crate::hyway::writing::reference::{field_type, reference, Owner};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::terms::term;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    type_names, HywayCall, HywayExpression, HywayGuardWord, HywayInput, HywayItem,
    HywayMathOperator, HywayPair,
};
use HywayExpression as E;

/// Writes hyway expressions as Rust.
pub struct ExpressionWriter<'s, 'g> {
    pub scope: &'s Scope<'g>,
    /// The Rust number type of each value, which a writer adds the names it introduces to.
    pub numbers: Numbers<'s, 'g>,
    pub ownership: Ownership<'s, 'g>,
    /// The variable the state is read through: `self` in a method.
    pub(super) state_name: &'static str,
    /// What the options are read through.
    options_path: String,
    /// The names that stand for a list still to be gone through.
    pub(super) flowing: BTreeSet<&'g str>,
    /// The names that stand for the start of a field, of which only the length is written.
    pub(super) list_starts: BTreeMap<String, String>,
}

/// Whether Rust keeps the state's field in a collection that grows and shrinks at both ends.
pub(super) fn is_deque(state: &HywayItem, field: &str) -> bool {
    let field = state.fields.iter().find(|other| other.name == field);
    let written = field.and_then(|field| field.keys.get(LANGUAGE));
    written.is_some_and(|written| written.starts_with(DEQUE))
}

/// Whether the operator works two whole numbers into a whole one by rounding down.
pub(super) fn is_rounded(operator: HywayMathOperator) -> bool {
    matches!(
        operator,
        HywayMathOperator::DividedDownBy | HywayMathOperator::Modulo
    )
}

/// A field given a value, which its name alone says where the two read the same.
pub(super) fn field_entry(key: String, value: &str) -> String {
    if key == value {
        key
    } else {
        format!("{key}: {value}")
    }
}

impl<'s, 'g> ExpressionWriter<'s, 'g> {
    pub fn new(scope: &'s Scope<'g>, state_name: &'static str, options_path: &str) -> Self {
        Self {
            scope,
            numbers: Numbers::new(scope),
            ownership: Ownership::new(scope),
            state_name,
            options_path: options_path.to_owned(),
            flowing: flowing_names(scope),
            list_starts: kept_parts(scope.item, |field| is_deque(&scope.game.state, field)),
        }
    }

    pub fn type_name(&self, type_name: &str) -> String {
        let game = self.scope.game;
        mapped_type(type_name, &game.map.types, &|inner| self.type_name(inner))
            .or_else(|| game.names.get(type_name).cloned())
            .unwrap_or_else(|| game.map.naming.type_name.name(type_name))
    }

    /// The type a game's own item takes an input as: a borrow of what is not copied nor kept.
    pub fn input_type(&self, item: &HywayItem, input: &HywayInput) -> String {
        let type_name = &input.type_name;
        if !self.ownership.is_lent(item, input) {
            return self.type_name(type_name);
        }
        if type_names::is_list(type_name) && !type_names::is_optional(type_name) {
            return format!("&[{}]", self.type_name(type_names::item(type_name)));
        }
        format!("&{}", self.type_name(type_name))
    }

    /// The name of the method a game's own item is written as.
    pub fn item_name(&self, item: &HywayItem) -> String {
        let game = self.scope.game;
        let own = game.names.get(&item.phrase).cloned();
        own.unwrap_or_else(|| mapped_item_name(item, &game.map))
    }

    /// What a name in scope is read through.
    pub fn path(&self, name: &str) -> Written {
        let reference = found(reference(self.scope, name), || {
            format!("the name \"{name}\"")
        })?;
        Ok(match reference.owner {
            Owner::Local => snake_name(&local_words(name, &reference.type_name)),
            Owner::Input => snake_name(name),
            Owner::State => self.field_path(name),
            Owner::Options => format!("{}.{}", self.options_path, snake_name(name)),
        })
    }

    /// The state's field called `field`, also where an input of the same name hides it.
    pub fn field_path(&self, field: &str) -> String {
        format!("{}.{}", self.state_name, snake_name(field))
    }

    /// The variant a word of the choice called `choice` is written as; `None` for anything else.
    fn choice_value(&self, expression: &HywayExpression, choice: &str) -> Option<String> {
        let word = choice_word(self.scope, expression, choice)?;
        Some(format!("{}::{}", self.type_name(choice), variant(word)))
    }

    /// A value where a type is expected ("" expects none): one of the type's choice words, or any
    /// expression.
    pub fn value(&self, expression: &HywayExpression, type_name: &str) -> Written {
        let choice = self.choice_value(expression, type_names::present(type_name));
        if let Some(value) = choice {
            return Ok(value);
        }
        match expression {
            E::Name(name) => self.named(name),
            E::Number(text) => Ok(text.clone()),
            E::Call(call) => self.call(call),
            E::Choose { .. } => {
                let natural = self.numbers.natural(expression)?;
                let is_apart = self.is_worked_apart(expression, &natural)?;
                self.chosen(expression, if is_apart { &natural } else { "" })
            }
            E::Math { .. } | E::Pick { .. } => {
                self.worked(expression, &self.numbers.natural(expression)?)
            }
            E::Negate(value) => Ok(format!("-{}", self.receiver(value)?)),
            E::Make { type_name, pairs } => Ok(format!(
                "{} {{ {} }}",
                self.type_name(type_name),
                self.pairs(type_name, pairs)?
            )),
            E::With { value, pairs } => self.changed(value, pairs),
            E::Is { .. } | E::Compare { .. } | E::Not(_) | E::Or(_) | E::And(_) | E::Has { .. } => {
                self.condition(expression, HywayGuardWord::When)
            }
            E::Text(_) | E::Found { .. } | E::Nearest(_) | E::Places { .. } | E::Playing { .. } => {
                Self::page_only(expression)
            }
            _ => self.list_form(expression),
        }
    }

    /// A value that a method is called on, a part is taken of or a sign stands before. A list made
    /// item by item then says what it is collected into, as nothing it is given to does.
    pub fn receiver(&self, expression: &HywayExpression) -> Written {
        let code = self.value(expression, "")?;
        Ok(if is_collected(expression) {
            format!("{}.collect::<Vec<_>>()", uncollected(&code))
        } else {
            term(code)
        })
    }

    /// Refuses an expression that only a page, which is TypeScript, has had a use for.
    fn page_only(expression: &HywayExpression) -> Written {
        let what = match expression {
            E::Found { .. } => "\"first ... in\" in rust yet",
            E::Nearest(_) => "\"nearest whole of\" in rust yet",
            E::Places { .. } => "\"to ... places\" in rust yet",
            E::Playing { .. } => "how long a pose plays in rust",
            _ => "a text in rust yet, but as the message of a refusal",
        };
        Err(refusal(format!("hyway cannot write {what}")))
    }

    /// One of two values, each as a `target` where they are numbers of different types.
    pub(super) fn chosen(&self, expression: &HywayExpression, target: &str) -> Written {
        let E::Choose {
            condition,
            chosen,
            otherwise,
        } = expression
        else {
            return self.value(expression, "");
        };
        let whole = type_of(self.scope, expression)?;
        let chosen = self.given(chosen, &whole, target)?;
        let otherwise = self.given(otherwise, &whole, target)?;
        let condition = self.condition(condition, HywayGuardWord::When)?;
        Ok(format!(
            "if {condition} {{ {chosen} }} else {{ {otherwise} }}"
        ))
    }

    /// A value like another but for the fields the pairs name.
    fn changed(&self, value: &HywayExpression, pairs: &[HywayPair]) -> Written {
        let type_name = type_of(self.scope, value)?;
        let changed = self.pairs(&type_name, pairs)?;
        let kept = if self.ownership.is_cloned(value)? {
            self.kept_fields(&type_name, value, pairs)?
        } else {
            format!("..{}", self.given(value, &type_name, "")?)
        };
        let type_name = self.type_name(&type_name);
        Ok(format!("{type_name} {{ {changed}, {kept} }}"))
    }

    /// The fields no pair names, each copied on its own: what the pairs replace is then not cloned.
    fn kept_fields(
        &self,
        type_name: &str,
        value: &HywayExpression,
        pairs: &[HywayPair],
    ) -> Written {
        let item = self.scope.game.items.get(type_name);
        let fields = item.into_iter().flat_map(|item| &item.fields);
        let kept: Written<Vec<_>> = fields
            .filter(|field| !pairs.iter().any(|pair| pair.name == field.name))
            .map(|field| {
                let kept = E::Call(HywayCall {
                    phrase: field.name.clone(),
                    inputs: vec![value.clone()],
                    rules: Vec::new(),
                });
                let kept = self.given(&kept, "", "")?;
                Ok(format!("{}: {kept}", snake_name(&field.name)))
            })
            .collect();
        Ok(kept?.join(", "))
    }

    /// The fields of a value of a type, one for each pair.
    fn pairs(&self, type_name: &str, pairs: &[HywayPair]) -> Written {
        let made = self.scope.game.items.get(type_name);
        let fields: Written<Vec<_>> = pairs
            .iter()
            .map(|pair| {
                let field = field_type(self.scope, type_name, &pair.name).unwrap_or("");
                let wanted = made.map(|made| self.numbers.member(made, &pair.name));
                let value = self.given(&pair.value, field, &wanted.unwrap_or_default())?;
                Ok(field_entry(snake_name(&pair.name), &value))
            })
            .collect();
        Ok(fields?.join(", "))
    }

    /// A value where the Rust number type `wanted` is expected: turned into it where its own type
    /// is another. Sides of different types and a negated number are turned side by side (into the
    /// left side's type when none is wanted), and sides of one type as a whole, but for whole ones
    /// that are wanted with a fraction: a difference below zero has one too. A number that does not
    /// fit panics; it is never cut short. "" wants no type.
    pub fn fitted(&self, expression: &HywayExpression, type_name: &str, wanted: &str) -> Written {
        let natural = self.numbers.natural(expression)?;
        let target = if wanted.is_empty() { &natural } else { wanted };
        if let E::Number(text) = expression {
            return self.numbers.digits(text, target);
        }
        if is_fractional(&natural) && is_whole(target) {
            return converted(String::new(), &natural, target);
        }
        let is_worked = match expression {
            // What is rounded down is worked out in whole numbers, and turned after.
            E::Math { operator, .. } => !(is_rounded(*operator) && is_fractional(target)),
            E::Pick { .. } | E::Choose { .. } => true,
            _ => false,
        };
        // Numbers written in digits are of the type that is wanted, also where one is chosen.
        if natural.is_empty() && is_worked && !wanted.is_empty() {
            return self.worked(expression, wanted);
        }
        if natural.is_empty() {
            return self.value(expression, type_name);
        }
        if let E::Negate(value) = expression {
            return Ok(format!("-{}", term(self.fitted(value, type_name, target)?)));
        }
        if is_worked && self.is_worked_apart(expression, target)? {
            return self.worked(expression, target);
        }
        converted(self.value(expression, type_name)?, &natural, target)
    }

    /// Whether the sides of the expression are each turned into the `target` it is wanted as.
    pub(super) fn is_worked_apart(
        &self,
        expression: &HywayExpression,
        target: &str,
    ) -> Written<bool> {
        Ok(is_fractional(target) || self.numbers.is_mixed(expression)?)
    }

    /// A value handed to something that keeps it as the Rust number type `wanted` and expects a
    /// `type_name`: wrapped in `Some` when the type may be nothing and the value is one that is
    /// there, and copied when it is a list of the state's.
    pub fn given(&self, expression: &HywayExpression, type_name: &str, wanted: &str) -> Written {
        let value_type = type_of(self.scope, expression)?;
        let is_wrapped = type_names::is_optional(type_name)
            && value_type != type_names::NOTHING
            && !type_names::is_optional(&value_type);
        let turned = self.turned_list(expression, type_names::present(type_name))?;
        let value = if let Some(turned) = turned {
            turned
        } else {
            let value = self.fitted(expression, type_name, wanted)?;
            self.ownership.owned(value, expression)?
        };
        Ok(if is_wrapped {
            format!("Some({value})")
        } else {
            value
        })
    }

    /// A word, a name in scope, or one of the game's own items that takes no input.
    fn named(&self, name: &str) -> Written {
        let game = self.scope.game;
        if let Some(value) = game.map.values.get(name) {
            return Ok(value.clone());
        }
        if reference(self.scope, name).is_some() {
            return self.path(name);
        }
        match game.items.get(name) {
            None => self.path(name),
            Some(item) if is_constant(item) => Ok(game.map.naming.constant.name(name)),
            Some(_) => self.call(&HywayCall {
                phrase: name.to_owned(),
                inputs: Vec::new(),
                rules: Vec::new(),
            }),
        }
    }
}
