use std::collections::HashMap;

use crate::data_formats::json::JsonValue;

/// Most values and string characters (UTF-16 units) that aliases may copy into one document, so a
/// small document of nested aliases ("billion laughs") fails instead of exhausting memory.
pub(super) const MAX_ALIAS_EXPANSION: usize = 1_000_000;

/// The anchored values of one document. A checkpoint lets a lookahead that fails undo the
/// anchors and alias expansions it read, without copying every anchor.
#[derive(Default)]
pub(super) struct Anchors {
    values: HashMap<String, JsonValue>,
    /// Each anchor set since the oldest open checkpoint, with the value it replaced.
    journal: Vec<(String, Option<JsonValue>)>,
    open_checkpoints: usize,
    expansion: usize,
}

/// Where a checkpoint was taken.
#[derive(Clone, Copy)]
pub(super) struct Checkpoint {
    journal_length: usize,
    expansion: usize,
}

impl Anchors {
    pub(super) fn set(&mut self, name: String, value: JsonValue) {
        let replaced = self.values.insert(name.clone(), value);
        if self.open_checkpoints > 0 {
            self.journal.push((name, replaced));
        }
    }

    /// A copy of the value anchored as `name`; the error says why there is none.
    pub(super) fn expand(&mut self, name: &str) -> Result<JsonValue, String> {
        let Some(value) = self.values.get(name) else {
            return Err(format!("unidentified alias \"{name}\""));
        };
        self.expansion += expansion_size(value, MAX_ALIAS_EXPANSION - self.expansion);
        if self.expansion > MAX_ALIAS_EXPANSION {
            return Err(format!(
                "aliases expand beyond {MAX_ALIAS_EXPANSION} values and characters"
            ));
        }
        Ok(value.clone())
    }

    pub(super) fn checkpoint(&mut self) -> Checkpoint {
        self.open_checkpoints += 1;
        Checkpoint {
            journal_length: self.journal.len(),
            expansion: self.expansion,
        }
    }

    /// Keeps what was read since `checkpoint`.
    pub(super) fn commit(&mut self) {
        self.close_checkpoint();
    }

    /// Undoes the anchors and expansions read since `checkpoint`.
    pub(super) fn roll_back(&mut self, checkpoint: Checkpoint) {
        while self.journal.len() > checkpoint.journal_length {
            let (name, replaced) = self
                .journal
                .pop()
                .expect("the journal is longer than the checkpoint");
            match replaced {
                Some(value) => self.values.insert(name, value),
                None => self.values.remove(&name),
            };
        }
        self.expansion = checkpoint.expansion;
        self.close_checkpoint();
    }

    fn close_checkpoint(&mut self) {
        self.open_checkpoints -= 1;
        if self.open_checkpoints == 0 {
            self.journal.clear();
        }
    }
}

// One per value plus the UTF-16 length of every string and key, counted only until it passes `limit`.
fn expansion_size(value: &JsonValue, limit: usize) -> usize {
    let mut size = 0;
    let mut pending = vec![value];
    while let Some(next) = pending.pop() {
        size += 1;
        match next {
            JsonValue::String(text) => size += text.encode_utf16().count(),
            JsonValue::Array(items) => pending.extend(items),
            JsonValue::Object(entries) => {
                for (key, entry) in entries {
                    size += key.encode_utf16().count();
                    pending.push(entry);
                }
            }
            JsonValue::Null | JsonValue::Bool(_) | JsonValue::Number(_) => {}
        }
        if size > limit {
            break;
        }
    }
    size
}
