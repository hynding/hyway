/// The symbol of each kind of item, by every word that is accepted for it.
const SYMBOLS: [(&str, &str); 14] = [
    ("function", "%"),
    ("f", "%"),
    ("fn", "%"),
    ("predicate", "?"),
    ("transition", "#"),
    ("t", "#"),
    ("trans", "#"),
    ("creation", "+"),
    ("type", "@"),
    ("choice", "|"),
    ("constant", "="),
    ("options", "*"),
    ("state", "$"),
    ("events", "!"),
];

const LOGIC_KINDS: &str = "%?#+";
const FIELD_KINDS: &str = "@*$!|";

/// The symbol a kind's word or symbol stands for; `None` when it is neither.
pub fn kind_symbol(kind: &str) -> Option<&'static str> {
    let mut symbols = SYMBOLS.iter();
    let found = symbols.find(|(word, symbol)| [*word, *symbol].contains(&kind));
    found.map(|(_, symbol)| *symbol)
}

/// Whether an item of the kind holds sentences.
pub fn is_logic_kind(kind: &str) -> bool {
    !kind.is_empty() && LOGIC_KINDS.contains(kind)
}

/// Whether an item of the kind holds fields or choice words.
pub fn is_field_kind(kind: &str) -> bool {
    !kind.is_empty() && FIELD_KINDS.contains(kind)
}
