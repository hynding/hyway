/// One input of a library's function, as it is declared.
#[derive(Debug)]
pub struct DeclaredInput {
    /// `None` for an input that is taken apart where it is declared.
    pub name: Option<String>,
    pub type_name: String,
}

/// What the declaration of a library's function says, in its language's own words.
#[derive(Debug)]
pub struct Signature {
    pub inputs: Vec<DeclaredInput>,
    /// The type of what the function gives.
    pub provides: String,
}
