use super::{HywayExpression, HywaySentence, HywayStepLine};

/// What one line of a step says.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HywayStepLineKind {
    /// A sentence of logic: `let`, `set`, `do`.
    Sentence(HywaySentence),
    /// An `each` with the lines it runs per item.
    Each {
        /// The name each item goes by.
        name: String,
        /// The list the items come from.
        list: HywayExpression,
        /// The lines under it.
        lines: Vec<HywayStepLine>,
    },
    /// `expect <condition>` or `expect not <condition>`.
    Expect {
        /// Whether the condition must not hold.
        is_negated: bool,
        /// The condition.
        condition: HywayExpression,
    },
    /// `expect <name> is not nothing`.
    Present(String),
    /// `expect <creation> refuses with <message>`.
    Refused {
        /// The creation, as a `do` sentence.
        sentence: HywaySentence,
        /// The name of the message it is expected to give.
        message: String,
    },
    /// `fill <options> from the table`.
    Fill(String),
    /// `where _name_ is <type> from the table`: the name of the table's rows.
    Table {
        /// The name of the rows.
        name: String,
        /// Their type.
        type_name: String,
    },
    /// `where _name_ is <type> written "<pattern>"`.
    Written {
        /// The placeholder's name.
        name: String,
        /// Its type.
        type_name: String,
        /// How one value is written, empty where the line does not say.
        pattern: String,
    },
    /// `native`: the step is written by hand.
    Native,
    /// A line the reader does not know yet.
    Unknown,
}
