/// One of the two pens a herd lives in.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pen {
    Left,
    Right,
}

/// What a critter is, and what a player or the shepherd says it is: a pen's herd, or a stray.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Left,
    Right,
    Stray,
}

impl From<Pen> for Kind {
    fn from(pen: Pen) -> Self {
        match pen {
            Pen::Left => Kind::Left,
            Pen::Right => Kind::Right,
        }
    }
}

impl Kind {
    /// The pen of a herd critter, or `None` for a stray.
    #[must_use]
    pub fn pen(self) -> Option<Pen> {
        match self {
            Kind::Left => Some(Pen::Left),
            Kind::Right => Some(Pen::Right),
            Kind::Stray => None,
        }
    }
}

/// A critter: how it looks (size, hue and spots, each between 0 and 1) and what it really is.
#[derive(Clone, Debug, PartialEq)]
pub struct Critter {
    pub features: Vec<f64>,
    pub kind: Kind,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
    Lost,
    Tied,
}

/// What the shepherd says a critter is, and how unusual it looked to the shepherd's isolation forest.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ShepherdGuess {
    pub choice: Kind,
    pub anomaly_score: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Event {
    Sorted {
        choice: Kind,
        shepherd_choice: Kind,
        kind: Kind,
        anomaly_score: f64,
    },
    Penned {
        pen: Pen,
    },
    Over {
        status: Status,
    },
}
