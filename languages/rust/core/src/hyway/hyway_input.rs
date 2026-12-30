/// One value an item takes: `Where _direction_ is *direction*`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayInput {
    /// The name the item's sentences call it by.
    pub name: String,
    /// Its type, which is its name where the line gives none.
    pub type_name: String,
}
