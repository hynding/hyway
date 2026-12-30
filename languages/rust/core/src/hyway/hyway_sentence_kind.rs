use super::page::HywayDrawing;
use super::{HywayBranch, HywayExpression, HywayPair, HywaySentence, HywayTextPart};

/// What one sentence of an item's logic says.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HywaySentenceKind {
    /// `give <value>`
    Give(HywayExpression),
    /// `add <value> to <field>`
    Add {
        /// What is added.
        value: HywayExpression,
        /// The list it is added to, or the number.
        field: String,
    },
    /// `set <field> to <value>`
    Set {
        /// What the field becomes.
        value: HywayExpression,
        /// The field that changes.
        field: String,
    },
    /// `stop`
    Stop,
    /// `refuse with "<message>"`: the message's words and the expressions between them.
    Refuse(Vec<HywayTextPart>),
    /// `let _name_ be <value>`
    Let {
        /// The name the value goes by from here on.
        name: String,
        /// The value.
        value: HywayExpression,
    },
    /// `do <phrase> with <inputs>`
    Do {
        /// The transition or creation that is done.
        phrase: String,
        /// The values it is handed.
        inputs: Vec<HywayExpression>,
    },
    /// `emit <event> with <pairs>`
    Emit {
        /// The event's word.
        event: String,
        /// What it carries.
        pairs: Vec<HywayPair>,
    },
    /// A `when` block: its branches (`when`, `otherwise when`, `otherwise`) in order.
    When(Vec<HywayBranch>),
    /// An `each` block, whose sentences run once per item of its list.
    Each {
        /// The name each item goes by.
        name: String,
        /// The list the items come from.
        list: HywayExpression,
        /// The sentences under it.
        sentences: Vec<HywaySentence>,
    },
    /// `draw <picture> at <place>`, which only a page's board says.
    Draw(Box<HywayDrawing>),
    /// A sentence the reader does not know yet, kept so the rest of its file can be read.
    Unknown,
}
