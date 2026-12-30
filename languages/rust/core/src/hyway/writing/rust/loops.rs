use super::item_writer::{indentation, ItemWriter};
use super::{paired_item, ListItem, PairedItem, UNREAD};
use crate::hyway::writing::expressions::names_read_in;
use crate::hyway::writing::Written;
use crate::hyway::{HywayExpression, HywaySentence};

/// A loop's head, after its `for`, and the lines inside it.
type Loop = (String, Vec<String>);

/// `each` blocks as `for` loops.
impl ItemWriter<'_, '_> {
    /// A block run once per item of a list or whole number of a run, whose name holds it meanwhile.
    pub(super) fn each_lines(
        &self,
        name: &str,
        (list, sentences): (&HywayExpression, &[HywaySentence]),
        depth: usize,
    ) -> Written<Vec<String>> {
        let (head, inner) = match paired_item(self.scope, name, (list, sentences)) {
            Some(paired) => self.paired_loop((name, list), (&paired, &sentences[1..]), depth)?,
            None => self.plain_loop(name, (list, sentences), depth)?,
        };
        let indent = indentation(depth);
        let mut lines = vec![format!("{indent}for {head} {{")];
        lines.extend(inner);
        lines.push(format!("{indent}}}"));
        Ok(lines)
    }

    fn plain_loop(
        &self,
        name: &str,
        (list, sentences): (&HywayExpression, &[HywaySentence]),
        depth: usize,
    ) -> Written<Loop> {
        let expressions = &self.expressions;
        let is_lent = true;
        let item = ListItem {
            name,
            list,
            is_lent,
        };
        let (path, inner) =
            expressions.with_item(item, || self.block_lines(sentences, depth + 1))?;
        let is_read = names_read_in(sentences).contains(&name);
        let item = if is_read { &path } else { UNREAD };
        if let HywayExpression::Range { from, to } = list {
            let (from, to) = (expressions.value(from, "")?, expressions.value(to, "")?);
            return Ok((format!("{item} in {from}..{to}"), inner));
        }
        let items = expressions.value(list, "")?;
        let items = expressions.ownership.borrowed(items, list);
        let taken = if expressions.is_list_copied(list)? {
            "&"
        } else {
            ""
        };
        Ok((format!("{taken}{item} in {items}"), inner))
    }

    /// A block run once per place of a list, with the item there, which its first sentence names.
    fn paired_loop(
        &self,
        (name, places): (&str, &HywayExpression),
        (paired, rest): (&PairedItem, &[HywaySentence]),
        depth: usize,
    ) -> Written<Loop> {
        let expressions = &self.expressions;
        let item = ListItem {
            name,
            list: places,
            is_lent: true,
        };
        let (place, inner) = expressions.with_item(item, || {
            expressions.declaration(paired.name, paired.value)?;
            self.block_lines(rest, depth + 1)
        })?;
        let is_lent = expressions.ownership.is_name_lent(paired.name);
        let taken = if is_lent { "" } else { "&" };
        let item = format!("{taken}{}", expressions.path(paired.name)?);
        let items = expressions.value(paired.list, "")?;
        let head = if names_read_in(rest).contains(&name) {
            format!("({place}, {item}) in {items}.iter().enumerate()")
        } else {
            let items = expressions.ownership.borrowed(items, paired.list);
            format!("{item} in {items}")
        };
        Ok((head, inner))
    }
}
