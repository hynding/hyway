use super::{
    HywayCall, HywayComparison, HywayListEnd, HywayMathOperator, HywayPair, HywayPick,
    HywayQuantity, HywayTextPart,
};

/// A value in a hyway sentence.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HywayExpression {
    /// A name or word: `status`.
    Name(String),
    /// A number as written: `-1.5`.
    Number(String),
    /// A comparison of equals: `status is ready`.
    Is {
        /// What stands before the `is`.
        left: Box<HywayExpression>,
        /// What stands after the `is`.
        right: Box<HywayExpression>,
    },
    /// A comparison of two numbers: `width < 4`.
    Compare {
        /// How the two are compared.
        operator: HywayComparison,
        /// The number before the operator.
        left: Box<HywayExpression>,
        /// The number after the operator.
        right: Box<HywayExpression>,
    },
    /// The opposite of a condition: `not wrap`, `status is not ready`.
    Not(Box<HywayExpression>),
    /// Conditions joined by `or`.
    Or(Vec<HywayExpression>),
    /// Conditions joined by `and`.
    And(Vec<HywayExpression>),
    /// A call of another phrase or a field of a value: `direction queueable of queue, turn`.
    Call(HywayCall),
    /// One of two values: `snake when eating, otherwise body`.
    Choose {
        /// What decides between the two.
        condition: Box<HywayExpression>,
        /// The value while the condition holds.
        chosen: Box<HywayExpression>,
        /// The value while it does not.
        otherwise: Box<HywayExpression>,
    },
    /// A search: `body has next`.
    Has {
        /// The list that is searched.
        list: Box<HywayExpression>,
        /// The item looked for.
        item: Box<HywayExpression>,
    },
    /// A list short of one end: `snake without its last`.
    Without {
        /// The whole list.
        list: Box<HywayExpression>,
        /// The end that is left out.
        end: HywayListEnd,
    },
    /// A list with an item put first: `next followed by body`.
    Followed {
        /// The item put first.
        first: Box<HywayExpression>,
        /// The list after it.
        rest: Box<HywayExpression>,
    },
    /// A sum or product: `width * height`.
    Math {
        /// What is done with the two numbers.
        operator: HywayMathOperator,
        /// The number before the operator.
        left: Box<HywayExpression>,
        /// The number after the operator.
        right: Box<HywayExpression>,
    },
    /// A negation: `-speedup ms`.
    Negate(Box<HywayExpression>),
    /// The lesser or greater of two numbers: `smaller of a and b`.
    Pick {
        /// Which of the two is picked.
        end: HywayPick,
        /// The number before the `and`.
        left: Box<HywayExpression>,
        /// The number after the `and`.
        right: Box<HywayExpression>,
    },
    /// A run of whole numbers: `0 up to length`.
    Range {
        /// The first number.
        from: Box<HywayExpression>,
        /// The number the run stops before.
        to: Box<HywayExpression>,
    },
    /// A list made from another: `each _part_ in snake as x of part`.
    Each {
        /// The name each item goes by.
        name: String,
        /// The list the items come from.
        list: Box<HywayExpression>,
        /// What each item becomes.
        value: Box<HywayExpression>,
    },
    /// The items a condition holds for: `those _part_ in snake where x of part is 0`.
    Those {
        /// The name each item goes by.
        name: String,
        /// The list the items come from.
        list: Box<HywayExpression>,
        /// What keeps an item.
        condition: Box<HywayExpression>,
    },
    /// Whether a condition holds for some or all items: `any _part_ in snake where ...`.
    Search {
        /// How many of the items it has to hold for.
        quantity: HywayQuantity,
        /// The name each item goes by.
        name: String,
        /// The list the items come from.
        list: Box<HywayExpression>,
        /// What is asked of an item.
        condition: Box<HywayExpression>,
    },
    /// What each event of one kind carries: `points of each clear in events`.
    Carried {
        /// The field each event carries.
        field: String,
        /// The kind of event.
        event: String,
        /// The events.
        list: Box<HywayExpression>,
    },
    /// The first event of a kind, or nothing: `first clear in events`.
    Found {
        /// The kind of event.
        event: String,
        /// The events.
        list: Box<HywayExpression>,
    },
    /// A number rounded to a whole one: `nearest whole of share`.
    Nearest(Box<HywayExpression>),
    /// A number written with so many decimals: `share to 2 places`.
    Places {
        /// The number.
        value: Box<HywayExpression>,
        /// How many decimals, as written.
        places: String,
    },
    /// A new value of a type: `a grid point with x -> 1, y -> 2`.
    Make {
        /// The type of the value.
        type_name: String,
        /// The value of each field.
        pairs: Vec<HywayPair>,
    },
    /// A value with some of its fields changed: `level with gems -> found`.
    With {
        /// The value as it was.
        value: Box<HywayExpression>,
        /// The fields that change.
        pairs: Vec<HywayPair>,
    },
    /// An empty list, by what it holds none of: `no directions`.
    None(String),
    /// A text with the values in its braces in their places: `"{moves} slides"`.
    Text(Vec<HywayTextPart>),
    /// How many ticks a pose of a picture plays for: `length of pose in player`.
    Playing {
        /// The pose.
        pose: Box<HywayExpression>,
        /// The picture.
        picture: String,
    },
}
