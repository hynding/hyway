/// What a `draw` sentence says of its picture without a value.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum HywayDrawingTrait {
    /// Its place is one between cells.
    Between,
    /// Its place is its middle.
    Centred,
    /// It stands on its place.
    Standing,
    /// It pops in when it is new.
    PoppingIn,
    /// It drops in when it is new.
    DroppingIn,
    /// It fades out once it is gone.
    FadingOut,
    /// It is drawn once for the events it shows and stays until it has moved.
    Once,
}
