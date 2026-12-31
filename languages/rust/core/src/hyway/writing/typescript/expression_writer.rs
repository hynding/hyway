use std::cell::RefCell;
use std::collections::BTreeMap;

use super::board::{picture_path, pose_name, sized_picture};
use super::{operand, text_code};
use crate::hyway::maps::{mapped_item_name, mapped_operation, mapped_type};
use crate::hyway::writing::bound_types::taken_types;
use crate::hyway::writing::call_inputs::{call_inputs, CallInput};
use crate::hyway::writing::choice_word::choice_word;
use crate::hyway::writing::filled_call::{filled_call, Filling};
use crate::hyway::writing::item_kinds::{is_constant, is_written_item, CHOICE};
use crate::hyway::writing::local_words::local_words;
use crate::hyway::writing::math_side::MathSide;
use crate::hyway::writing::reference::is_path;
use crate::hyway::writing::reference::{field_type, reference, Owner};
use crate::hyway::writing::rule_shape::rule_shape;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::terms::{is_one_term, term};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    type_names, HywayCall, HywayExpression, HywayGuardWord, HywayItem, HywayMathOperator,
    HywayPair, HywayPick, HywayRule, HywayTextPart,
};
use crate::patterns::naming_conventions::camel_case;
use HywayExpression as E;

/// Writes hyway expressions as TypeScript.
pub struct ExpressionWriter<'s, 'g> {
    pub(super) scope: &'s Scope<'g>,
    /// The variable the state is read through.
    state_name: String,
    /// What the options are read through.
    options_path: String,
    /// The names that stand for the start of a field of the state, of which only the length is
    /// written.
    pub(super) list_starts: BTreeMap<String, String>,
    /// The names that stand for what another name already holds, with its path.
    aliases: RefCell<BTreeMap<String, String>>,
}

/// Whether a value is written as an object, which an arrow function gives in parentheses.
pub(super) fn is_object(value: &HywayExpression) -> bool {
    matches!(value, E::Make { .. } | E::With { .. })
}

/// What a value written as `code` is as the body of an arrow function.
pub(super) fn body(value: &HywayExpression, code: String) -> String {
    if is_object(value) {
        format!("({code})")
    } else {
        code
    }
}

impl<'s, 'g> ExpressionWriter<'s, 'g> {
    pub fn new(scope: &'s Scope<'g>, state_name: &str, options_path: &str) -> Self {
        Self {
            scope,
            state_name: state_name.to_owned(),
            options_path: options_path.to_owned(),
            list_starts: super::list_starts::list_starts(scope),
            aliases: RefCell::default(),
        }
    }

    pub fn type_name(&self, type_name: &str) -> String {
        let game = self.scope.game;
        mapped_type(type_name, &game.map.types, &|inner| self.type_name(inner))
            .or_else(|| game.names.get(type_name).cloned())
            .unwrap_or_else(|| game.map.naming.type_name.name(type_name))
    }

    /// The type of what a function is handed or gives, whose lists are for reading alone on a page.
    pub fn handed_type(&self, type_name: &str) -> String {
        let is_readonly = self.scope.game.is_shown() && type_names::is_list(type_name);
        let readonly = if is_readonly { "readonly " } else { "" };
        format!("{readonly}{}", self.type_name(type_name))
    }

    /// The name of the function a game's own item is written as.
    pub fn item_name(&self, item: &HywayItem) -> String {
        let game = self.scope.game;
        let own = game.names.get(&item.phrase).cloned();
        own.unwrap_or_else(|| mapped_item_name(item, &game.map))
    }

    /// Lets `name` stand for what `path` already holds.
    pub fn set_alias(&self, name: &str, path: &str) {
        let mut aliases = self.aliases.borrow_mut();
        aliases.insert(name.to_owned(), path.to_owned());
    }

    /// Lets `name` stand for itself again.
    pub fn remove_alias(&self, name: &str) {
        self.aliases.borrow_mut().remove(name);
    }

    /// What a name in scope is read through.
    pub fn path(&self, name: &str) -> Written {
        if let Some(path) = self.aliases.borrow().get(name) {
            return Ok(path.clone());
        }
        let reference = found(reference(self.scope, name), || {
            format!("the name \"{name}\"")
        })?;
        let key = camel_case(name);
        Ok(match reference.owner {
            Owner::Local => camel_case(&local_words(name, &reference.type_name)),
            Owner::Input => key,
            Owner::State => format!("{}.{key}", self.state_name),
            Owner::Options => format!("{}.{key}", self.options_path),
        })
    }

    /// A name given a value, whose type it holds from here on; only a length for the start of a
    /// list.
    pub fn declaration(&self, name: &str, value: &HywayExpression) -> Written {
        let made = self.value(value, "")?;
        self.scope.set_local(name, &type_of(self.scope, value)?);
        if self.list_starts.contains_key(name) {
            return self.length_declaration(name, value);
        }
        let annotation = self
            .worded_type(value)
            .map_or_else(String::new, |type_name| {
                format!(": {}", self.type_name(type_name))
            });
        Ok(format!("const {}{annotation} = {made};", self.path(name)?))
    }

    /// The type of a new value that has a choice's word in it, which on its own TypeScript takes
    /// for any text.
    fn worded_type<'v>(&self, value: &'v HywayExpression) -> Option<&'v str> {
        let E::Make { type_name, pairs } = value else {
            return None;
        };
        let is_word = |pair: &HywayPair| {
            let field = field_type(self.scope, type_name, &pair.name).unwrap_or("");
            choice_word(self.scope, &pair.value, type_names::present(field)).is_some()
        };
        pairs.iter().any(is_word).then_some(type_name)
    }

    /// A value where a type is expected ("" expects none): one of the type's choice words, or any
    /// expression.
    pub fn value(&self, expression: &HywayExpression, type_name: &str) -> Written {
        let word = choice_word(self.scope, expression, type_names::present(type_name));
        if let Some(word) = word {
            return Ok(format!("\"{}\"", camel_case(&word.name)));
        }
        match expression {
            E::Name(name) => self.named(name),
            E::Call(call) => self.call(call),
            E::Choose {
                condition,
                chosen,
                otherwise,
            } => self.choice((condition, chosen, otherwise), type_name),
            E::Make { type_name, pairs } => Ok(format!("{{ {} }}", self.pairs(type_name, pairs)?)),
            E::With { value, pairs } => {
                let pairs = self.pairs(&type_of(self.scope, expression)?, pairs)?;
                Ok(format!("{{ ...{}, {pairs} }}", self.receiver(value)?))
            }
            E::Text(parts) => self.text(parts),
            E::Playing { pose, picture } => self.pose_length(pose, picture),
            E::None(_)
            | E::Without { .. }
            | E::Followed { .. }
            | E::Range { .. }
            | E::Each { .. }
            | E::Those { .. }
            | E::Search { .. }
            | E::Carried { .. }
            | E::Found { .. } => self.list_form(expression),
            E::Is { .. } | E::Compare { .. } | E::Not(_) | E::Or(_) | E::And(_) | E::Has { .. } => {
                self.condition(expression, HywayGuardWord::When)
            }
            E::Number(_)
            | E::Math { .. }
            | E::Negate(_)
            | E::Pick { .. }
            | E::Nearest(_)
            | E::Places { .. } => self.number(expression),
        }
    }

    /// A value that a method is called on, a part is taken of or a sign stands before.
    pub fn receiver(&self, expression: &HywayExpression) -> Written {
        Ok(term(self.value(expression, "")?))
    }

    /// One of two values, by whether a condition holds.
    fn choice(
        &self,
        (condition, chosen, otherwise): (&HywayExpression, &HywayExpression, &HywayExpression),
        type_name: &str,
    ) -> Written {
        let condition = self.condition(condition, HywayGuardWord::When)?;
        let chosen = self.value(chosen, type_name)?;
        let otherwise = self.value(otherwise, type_name)?;
        Ok(format!("{condition} ? {chosen} : {otherwise}"))
    }

    /// The forms that make a number, or write one.
    fn number(&self, expression: &HywayExpression) -> Written {
        match expression {
            E::Number(text) => Ok(text.clone()),
            E::Math {
                operator,
                left,
                right,
            } => self.math(*operator, left, right),
            E::Negate(value) => Ok(format!("-{}", self.receiver(value)?)),
            E::Pick { end, left, right } => {
                let operation = match end {
                    HywayPick::Smaller => "smaller of {a} and {b}",
                    HywayPick::Larger => "larger of {a} and {b}",
                };
                let codes = [
                    ("a", &*self.value(left, "")?),
                    ("b", &*self.value(right, "")?),
                ];
                Ok(mapped_operation(&self.scope.game.map, operation, &codes))
            }
            E::Nearest(value) => Ok(format!("Math.round({})", self.value(value, "")?)),
            E::Places { value, places } => {
                let number = self.value(value, "")?;
                Ok(match **value {
                    E::Name(_) | E::Call(_) if is_one_term(&number) => {
                        format!("{number}.toFixed({places})")
                    }
                    _ => format!("({number}).toFixed({places})"),
                })
            }
            _ => self.value(expression, ""),
        }
    }

    fn math(
        &self,
        operator: HywayMathOperator,
        left: &HywayExpression,
        right: &HywayExpression,
    ) -> Written {
        let [a, b] = [(left, false), (right, true)].map(|(value, is_right)| {
            let side = MathSide {
                operator,
                value,
                is_right,
            };
            Written::Ok(operand(self.value(value, "")?, side))
        });
        let (a, b) = (a?, b?);
        let words = operator.words();
        Ok(match operator {
            HywayMathOperator::DividedDownBy | HywayMathOperator::Modulo => mapped_operation(
                &self.scope.game.map,
                &format!("{{a}} {words} {{b}}"),
                &[("a", &a), ("b", &b)],
            ),
            _ => format!("{a} {words} {b}"),
        })
    }

    /// A text with its values in place, those of a list with a space between them; one that is
    /// another text, a choice's word or a list and nothing else is that alone.
    fn text(&self, parts: &[HywayTextPart]) -> Written {
        let part = |held: &HywayExpression| {
            let value = self.value(held, "")?;
            let is_list = type_names::is_list(&type_of(self.scope, held)?);
            Ok(if is_list {
                format!("{}.join(\" \")", term(value))
            } else {
                value
            })
        };
        if let [HywayTextPart::Held(only)] = parts {
            let type_name = type_of(self.scope, only)?;
            let item = self.scope.game.items.get(&type_name);
            let is_word = item.is_some_and(|item| item.kind == CHOICE);
            if is_word || type_name == type_names::TEXT || type_names::is_list(&type_name) {
                return part(only);
            }
        }
        text_code(parts, part)
    }

    /// How many ticks a pose of one of the page's pictures plays for.
    fn pose_length(&self, pose: &HywayExpression, picture: &str) -> Written {
        let sized = sized_picture(self.scope.game, picture)?;
        let said = pose_name(self, pose, &[sized])?;
        Ok(format!("getPoseTicks({}, {said})", picture_path(picture)))
    }

    /// The keys of an object of a type, one for each pair.
    fn pairs(&self, type_name: &str, pairs: &[HywayPair]) -> Written {
        let keys: Written<Vec<_>> = pairs
            .iter()
            .map(|pair| {
                let expected = field_type(self.scope, type_name, &pair.name).unwrap_or("");
                self.pair(&pair.name, &pair.value, expected)
            })
            .collect();
        Ok(keys?.join(", "))
    }

    /// One key of an object, whose value is expected to be of `type_name`.
    pub fn pair(&self, name: &str, value: &HywayExpression, type_name: &str) -> Written {
        let key = camel_case(name);
        let value = self.value(value, type_name)?;
        Ok(if key == value {
            key
        } else {
            format!("{key}: {value}")
        })
    }

    /// A call's inputs as code, each where the called item's input of the same place expects it.
    pub fn inputs(
        &self,
        phrase: &str,
        inputs: &[HywayExpression],
        rules: &[HywayRule],
    ) -> Written<Vec<String>> {
        let types = taken_types(self.scope, phrase, (inputs, rules))?;
        call_inputs(self.scope.game.items.get(phrase), inputs, rules)?
            .into_iter()
            .enumerate()
            .map(|(index, input)| {
                let type_name = types.get(index).map_or("", String::as_str);
                match input {
                    CallInput::Rule(rule) => self.rule(rule, type_name),
                    CallInput::Value(value) => self.value(value, type_name),
                }
            })
            .collect()
    }

    /// A rule as an arrow function. The names it gives hold their types while its value is written.
    fn rule(&self, rule: &HywayRule, type_name: &str) -> Written {
        let shape = rule_shape(rule, type_name)?;
        self.scope.with_locals(&shape.items, || {
            let names: Written<Vec<_>> = shape.items.iter().map(|(n, _)| self.path(n)).collect();
            let value = match rule.word {
                Some(word) => self.condition(&rule.value, word)?,
                None => self.value(&rule.value, &shape.provides)?,
            };
            let names = names?.join(", ");
            Ok(format!("({names}) => {}", body(&rule.value, value)))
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

    /// `first of`, `last of` and `length of` a list and a field of a value; `None` for any other
    /// call.
    fn member(&self, phrase: &str, inputs: &[HywayExpression]) -> Written<Option<String>> {
        let [owner] = inputs else {
            return Ok(None);
        };
        let value = self.receiver(owner)?;
        let owner_type = type_of(self.scope, owner)?;
        // A part of a list that may be nothing is nothing when it is, and when it has no such item.
        let is_optional = type_names::is_optional(&owner_type);
        Ok(match phrase {
            "first" if is_optional => Some(format!("{value}?.[0] ?? null")),
            "last" if is_optional => Some(format!("{value}?.at(-1) ?? null")),
            "length" if is_optional => Some(format!("{value}?.length ?? null")),
            "first" => Some(format!("getRequiredItem({value}, 0)")),
            "last" if is_path(self.scope, owner)? => {
                Some(format!("getRequiredItem({value}, {value}.length - 1)"))
            }
            // A list that is made here is made once.
            "last" => Some(format!("getRequiredItem({value}.slice(-1), 0)")),
            "length" => Some(format!("{value}.length")),
            _ => field_type(self.scope, &owner_type, phrase)
                .map(|_| format!("{value}.{}", camel_case(phrase))),
        })
    }

    fn call(&self, call: &HywayCall) -> Written {
        let HywayCall {
            phrase,
            inputs,
            rules,
        } = call;
        if let Some(member) = self.member(phrase, inputs)? {
            return Ok(member);
        }
        let game = self.scope.game;
        let item = game.items.get(phrase);
        let mut values = self.inputs(phrase, inputs, rules)?;
        if let Some(item) = item.filter(|item| is_written_item(item)) {
            if !is_stateless(game, item) {
                values.insert(0, self.state_name.clone());
            }
            return Ok(format!("{}({})", self.item_name(item), values.join(", ")));
        }
        let wrapped = item.and_then(|item| Some((item, item.wraps.get("typescript")?)));
        let (item, export) = found(wrapped, || format!("the typescript export of \"{phrase}\""))?;
        let Some(called_as) = &export.called_as else {
            return Ok(format!("{}({})", export.name, values.join(", ")));
        };
        let fillings: Vec<_> = item
            .inputs
            .iter()
            .zip(values)
            .map(|(input, value)| Filling {
                name: &input.name,
                value,
                is_borrowed: false,
            })
            .collect();
        Ok(filled_call(called_as, &fillings))
    }

    /// A refusal of what cannot be written of a run of whole numbers.
    pub(super) fn run_refusal(problem: &str) -> crate::hyway::HywayError {
        refusal(format!("hyway cannot write \"up to\" yet, but {problem}"))
    }
}
