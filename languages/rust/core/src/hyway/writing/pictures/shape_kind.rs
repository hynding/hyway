/// What a line of a picture draws.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShapeKind {
    Box,
    Circle,
    Oval,
    Line,
    Path,
    Text,
    /// Several shapes that something is said of at once.
    Together,
    /// Another picture of the file.
    Part,
}

impl ShapeKind {
    /// The tag of the element an SVG has for it.
    pub const fn tag(self) -> &'static str {
        match self {
            Self::Box => "rect",
            Self::Circle => "circle",
            Self::Oval => "ellipse",
            Self::Line => "polyline",
            Self::Path => "path",
            Self::Text => "text",
            Self::Together | Self::Part => "g",
        }
    }

    /// What it has to say, besides its place.
    pub const fn needed(self) -> &'static [&'static str] {
        match self {
            Self::Box | Self::Oval => &["wide", "high"],
            Self::Circle => &["round"],
            Self::Text => &["tall"],
            _ => &[],
        }
    }

    /// Whether it may say `measure`, which each kind has for its place and how thick its line is.
    pub fn is_measured(self, measure: &str) -> bool {
        let is_anywhere = ["across", "down", "thick"].contains(&measure);
        let is_rounded = self == Self::Box && measure == "round";
        is_anywhere || is_rounded || self.needed().contains(&measure)
    }

    /// Whether its place is where it is moved to; the others have it in attributes.
    pub const fn is_moved(self) -> bool {
        matches!(self, Self::Path | Self::Line | Self::Together | Self::Part)
    }
}
