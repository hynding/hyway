/// What a chunk says of its item or section. The order is the one an item's chunks are written in;
/// those from `Settings` on have no place in it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum ChunkKind {
    Logic,
    Fields,
    Wraps,
    Steps,
    Scenario,
    Settings,
    Native,
    Unknown,
}

/// A run of lines of a hyway block that says one thing about its item or section.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Chunk {
    pub kind: ChunkKind,
    pub text: String,
}
