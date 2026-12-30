use super::{is_amount, is_blank};

/// A picture's first line: `100 wide, 100 high`, and how much more there is around that.
pub struct PictureSize<'t> {
    pub wide: &'t str,
    pub high: &'t str,
    /// "" when the line says nothing of it.
    pub around: &'t str,
}

impl<'t> PictureSize<'t> {
    /// The size a line says; `None` for one that says none.
    pub fn read(line: &'t str) -> Option<Self> {
        let (wide, rest) = line.split_once(" wide, ")?;
        let (high, rest) = rest.split_once(" high")?;
        let around = if rest.is_empty() {
            ""
        } else {
            let around = rest.strip_prefix(", ")?.strip_suffix(" around")?;
            Some(around).filter(|around| is_amount(around))?
        };
        let mut sides = [wide, high].into_iter();
        let is_sized = sides.all(|side| is_amount(side) || is_blank(side));
        is_sized.then_some(Self { wide, high, around })
    }
}
