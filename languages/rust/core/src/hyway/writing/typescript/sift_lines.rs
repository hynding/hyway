use super::block;
use super::item_writer::{indentation, ItemWriter};
use crate::hyway::writing::sifts::{Sift, Stage, StageKind};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayQuantity};
use crate::patterns::naming_conventions::camel_case;

/// Lists made one from another as one loop that keeps only the items of the last.
impl ItemWriter<'_, '_> {
    /// The loop, after the list it fills and before what is handed back.
    pub(super) fn sift_lines(&self, sift: &Sift, depth: usize) -> Written<Vec<String>> {
        let Sift {
            stages,
            name,
            is_given,
        } = sift;
        let (Some(first), Some(last)) = (stages.first(), stages.last()) else {
            return Ok(Vec::new());
        };
        let indent = indentation(depth);
        let kept = camel_case(name);
        let list_type = type_of(self.scope, first.list)?;
        self.scope
            .set_local(first.name, type_names::item(&list_type));
        let mut lines = vec![format!("{indent}{} {{", self.loop_head(first)?)];
        lines.extend(self.stage_lines(stages, &kept, depth + 1)?);
        lines.push(format!("{indent}}}"));
        let item = match last.kind {
            StageKind::Each => type_of(self.scope, last.asked)?,
            _ => self.scope.local(last.name).unwrap_or_default(),
        };
        for stage in stages {
            self.scope.remove_local(stage.name);
            self.expressions.remove_alias(stage.name);
        }
        if let StageKind::Search(quantity) = last.kind {
            let is_every = quantity == HywayQuantity::Every;
            lines.push(format!("{indent}return {is_every};"));
            return Ok(lines);
        }
        let list_type = type_names::list(&item);
        let type_name = self.expressions.type_name(&list_type);
        lines.insert(0, format!("{indent}const {kept}: {type_name} = [];"));
        if *is_given {
            lines.push(format!("{indent}return {kept};"));
        } else {
            self.scope.set_local(name, &list_type);
        }
        Ok(lines)
    }

    fn loop_head(&self, stage: &Stage) -> Written {
        let path = self.expressions.path(stage.name)?;
        self.for_head(&path, stage.list)
    }

    /// What the loop does with one item, from the first of the stages on.
    fn stage_lines(&self, stages: &[Stage], kept: &str, depth: usize) -> Written<Vec<String>> {
        let Some((stage, others)) = stages.split_first() else {
            return Ok(Vec::new());
        };
        let indent = indentation(depth);
        match stage.kind {
            StageKind::Those => self.kept_lines(stages, kept, depth),
            StageKind::Search(quantity) => {
                let (word, is_found) = match quantity {
                    HywayQuantity::Any => (HywayGuardWord::When, true),
                    HywayQuantity::Every => (HywayGuardWord::Unless, false),
                };
                let held = self.expressions.condition(stage.asked, word)?;
                Ok(vec![format!("{indent}if ({held}) return {is_found};")])
            }
            StageKind::Each => {
                let Some(next) = others.first() else {
                    let made = self.expressions.value(stage.asked, "")?;
                    return Ok(vec![format!("{indent}{kept}.push({made});")]);
                };
                let made = self.expressions.declaration(next.name, stage.asked)?;
                let mut lines = vec![format!("{indent}{made}")];
                lines.extend(self.stage_lines(others, kept, depth)?);
                Ok(lines)
            }
        }
    }

    /// The items that every one of the next conditions holds for, and what is done with them.
    fn kept_lines(&self, stages: &[Stage], kept: &str, depth: usize) -> Written<Vec<String>> {
        let is_keeping = |stage: &&Stage| stage.kind == StageKind::Those;
        let count = stages.iter().take_while(is_keeping).count();
        let (keeping, later) = stages.split_at(count);
        let path = self.shared_path(&stages[..stages.len().min(count + 1)])?;
        let condition = match keeping {
            [only] => only.asked.clone(),
            _ => HywayExpression::And(keeping.iter().map(|stage| stage.asked.clone()).collect()),
        };
        let condition = self
            .expressions
            .condition(&condition, HywayGuardWord::When)?;
        let head = format!("if ({condition})");
        match later {
            [] => Ok(block(&head, &[format!("{kept}.push({path});")], depth)),
            [last] if last.kind == StageKind::Each => {
                Ok(block(&head, &self.stage_lines(later, kept, 0)?, depth))
            }
            _ => {
                let indent = indentation(depth);
                let mut lines = vec![format!("{indent}{head} {{")];
                lines.extend(self.stage_lines(later, kept, depth + 1)?);
                lines.push(format!("{indent}}}"));
                Ok(lines)
            }
        }
    }

    /// The name of the first stage's item, which the others' items go by too: an item that is only
    /// kept is still the one before it.
    fn shared_path(&self, stages: &[Stage]) -> Written {
        let Some((first, others)) = stages.split_first() else {
            return Ok(String::new());
        };
        let path = self.expressions.path(first.name)?;
        let type_name = self.scope.local(first.name).unwrap_or_default();
        for other in others.iter().filter(|other| other.name != first.name) {
            self.scope.set_local(other.name, &type_name);
            self.expressions.set_alias(other.name, &path);
        }
        Ok(path)
    }
}
