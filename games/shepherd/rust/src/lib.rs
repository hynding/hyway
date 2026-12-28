//! Shepherd: sort each critter that wanders up into the left pen, the right pen, or away as a
//! stray, against a shepherd who learns the herds with a random forest and spots strays with an
//! isolation forest. Turn-based, pure and UI-agnostic: `sort` gives the events to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::machine_learning::decision_trees::TrainingSet;
use hyway_core::machine_learning::isolation_forests::{IsolationForest, IsolationForestOptions};
use hyway_core::machine_learning::random_forests::{RandomForest, RandomForestOptions};
use hyway_core::math::geometry::euclidean_distance;
use hyway_core::math::random::{random_boolean, random_number, retried_result};
use hyway_core::math::statistics::mean;

pub use hyway_core::math::random::Rng;

/// How many features a look has: size, hue and spots.
pub const FEATURE_COUNT: usize = 3;

/// The fewest critters a game brings.
pub const MIN_ROUNDS: usize = 1;

/// The most critters a game brings.
pub const MAX_ROUNDS: usize = 50;

/// The fewest critters a pen starts with.
pub const MIN_PEN_SIZE: usize = 2;

/// The most critters a pen starts with.
pub const MAX_PEN_SIZE: usize = 20;

/// The furthest a herd's critters may stray from the herd's look.
pub const MAX_SPREAD: f64 = 0.3;

/// Draws allowed to find looks that are different enough before giving up.
const MAX_DRAWS: usize = 50;

/// How far a herd's look stays from the ends of every feature.
const HERD_MARGIN: f64 = 0.2;

/// How different the two herds look at least: the distance between their looks.
const MIN_HERD_DISTANCE: f64 = 0.45;

/// How different a stray looks from each herd at least.
const MIN_STRAY_DISTANCE: f64 = 0.35;

/// The chance that a critter of a herd comes from the right herd rather than the left.
const RIGHT_HERD_CHANCE: f64 = 0.5;

/// Trees in the shepherd's random forest.
const SHEPHERD_TREE_COUNT: usize = 25;

/// Trees in the shepherd's isolation forest.
const ISOLATION_TREE_COUNT: usize = 50;

/// The anomaly score at which the shepherd calls a critter a stray.
const STRAY_SCORE: f64 = 0.58;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Options {
    /// Critters to sort before the game ends, 1 to 50.
    pub rounds: usize,
    /// Critters in each pen at the start, 2 to 20.
    pub pen_size: usize,
    /// Chance that the next critter is a stray, 0 to 1.
    pub stray_chance: f64,
    /// How far a herd's critters stray from the herd's look in each feature, 0 to 0.3.
    pub spread: f64,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            rounds: 10,
            pen_size: 10,
            stray_chance: 0.25,
            spread: 0.1,
        }
    }
}

/// What a critter is, and what the player or the shepherd says it is.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Left,
    Right,
    Stray,
}

/// Whether the game is still being played, and for whom it ended.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
    Lost,
    Tied,
}

/// How a critter looks and what it really is.
#[derive(Clone, Debug, PartialEq)]
pub struct Critter {
    /// Its size, hue and spots, each between 0 and 1, in that order.
    pub look: Vec<f64>,
    pub kind: Kind,
}

/// A critter of each herd that looks just as its herd does.
#[derive(Clone, Debug, PartialEq)]
pub struct HerdPair {
    pub left: Critter,
    pub right: Critter,
}

/// What sorting reports, for the renderer to animate.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Event {
    Sorted {
        choice: Kind,
        shepherd_choice: Kind,
        kind: Kind,
        anomaly_score: f64,
    },
    Penned {
        pen: Kind,
    },
    Over {
        status: Status,
    },
}

#[derive(Clone, Debug, PartialEq)]
pub struct GameState {
    pub options: Options,
    pub herds: HerdPair,
    /// Every critter known to be in a pen, in the order they arrived.
    pub pens: Vec<Critter>,
    /// The critter waiting to be sorted.
    pub critter: Critter,
    /// The round being played, from 1 up to the rounds option.
    pub round: usize,
    pub player_score: usize,
    pub shepherd_score: usize,
    /// What the shepherd said the last critter was, once one is sorted.
    pub shepherd_choice: Option<Kind>,
    pub status: Status,
}

impl GameState {
    /// A look with each feature at random from `low` up to `high`.
    fn drawn_look(low: f64, high: f64, random: &mut impl Rng) -> Vec<f64> {
        (0..FEATURE_COUNT)
            .map(|_| random_number(low, high, random))
            .collect()
    }

    /// One try at two herds; nothing when they look too much alike.
    fn tried_herds(random: &mut impl Rng) -> Option<HerdPair> {
        let left_look = Self::drawn_look(HERD_MARGIN, 1.0 - HERD_MARGIN, random);
        let right_look = Self::drawn_look(HERD_MARGIN, 1.0 - HERD_MARGIN, random);
        if euclidean_distance(&left_look, &right_look) < MIN_HERD_DISTANCE {
            return None;
        }
        let left = Critter {
            look: left_look,
            kind: Kind::Left,
        };
        let right = Critter {
            look: right_look,
            kind: Kind::Right,
        };
        Some(HerdPair { left, right })
    }

    /// One try at a stray; nothing when it looks too much like one of the herds.
    fn tried_stray(herds: &HerdPair, random: &mut impl Rng) -> Option<Critter> {
        let look = Self::drawn_look(0.0, 1.0, random);
        if euclidean_distance(&look, &herds.left.look) < MIN_STRAY_DISTANCE {
            return None;
        }
        if euclidean_distance(&look, &herds.right.look) < MIN_STRAY_DISTANCE {
            return None;
        }
        Some(Critter {
            look,
            kind: Kind::Stray,
        })
    }

    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    fn stray_critter(herds: &HerdPair, random: &mut impl Rng) -> Critter {
        let stray = retried_result(MAX_DRAWS, || Self::tried_stray(herds, random));
        let Some(stray) = stray else {
            panic!("could not draw a stray that looks different enough");
        };
        stray
    }

    /// A feature at most `spread` away from the herd's, kept between 0 and 1.
    fn drifted_feature(feature: f64, spread: f64, random: &mut impl Rng) -> f64 {
        let drifted = random_number(feature - spread, feature + spread, random);
        let raised = drifted.max(0.0);
        raised.min(1.0)
    }

    /// A critter that looks nearly like its herd.
    fn herd_critter(herd: &Critter, spread: f64, random: &mut impl Rng) -> Critter {
        let look: Vec<_> = herd
            .look
            .iter()
            .copied()
            .map(|feature| Self::drifted_feature(feature, spread, random))
            .collect();
        Critter {
            look,
            kind: herd.kind,
        }
    }

    /// The next critter to sort: a stray with the stray chance, else one of either herd.
    fn next_critter(herds: &HerdPair, options: Options, random: &mut impl Rng) -> Critter {
        if random_boolean(options.stray_chance, random) {
            return Self::stray_critter(herds, random);
        }
        let herd = if random_boolean(RIGHT_HERD_CHANCE, random) {
            herds.right.clone()
        } else {
            herds.left.clone()
        };
        Self::herd_critter(&herd, options.spread, random)
    }

    /// The first round, with both pens empty.
    fn start_round(herds: HerdPair, critter: Critter, options: Options) -> Self {
        Self {
            options,
            pens: Vec::new(),
            round: 1,
            player_score: 0,
            shepherd_score: 0,
            shepherd_choice: None,
            status: Status::Playing,
            herds,
            critter,
        }
    }

    fn fill_pens(&mut self, random: &mut impl Rng) {
        for _ in 0..self.options.pen_size {
            self.pens.push(Self::herd_critter(
                &self.herds.left,
                self.options.spread,
                random,
            ));
            self.pens.push(Self::herd_critter(
                &self.herds.right,
                self.options.spread,
                random,
            ));
        }
    }

    /// Two herds with looks of their own, `pen size` critters of each in its pen, and the first
    /// critter to sort.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> Self {
        assert!(
            (MIN_ROUNDS..=MAX_ROUNDS).contains(&options.rounds),
            "rounds must be between {MIN_ROUNDS} and {MAX_ROUNDS}"
        );
        assert!(
            (MIN_PEN_SIZE..=MAX_PEN_SIZE).contains(&options.pen_size),
            "pen size must be between {MIN_PEN_SIZE} and {MAX_PEN_SIZE}"
        );
        assert!(
            (0.0..=1.0).contains(&options.stray_chance),
            "stray chance must be between 0 and 1"
        );
        assert!(
            (0.0..=MAX_SPREAD).contains(&options.spread),
            "spread must be between 0 and {MAX_SPREAD}"
        );
        let herds = retried_result(MAX_DRAWS, || Self::tried_herds(random));
        let Some(herds) = herds else {
            panic!("could not draw two herds that look different enough");
        };
        let critter = Self::next_critter(&herds, options, random);
        let mut state = Self::start_round(herds, critter, options);
        state.fill_pens(random);
        state
    }

    /// The critters of one herd among some.
    #[must_use]
    pub fn herd(critters: &[Critter], pen: Kind) -> Vec<Critter> {
        critters
            .iter()
            .filter(|&penned| penned.kind == pen)
            .cloned()
            .collect()
    }

    /// How many critters are in one of the pens.
    #[must_use]
    pub fn pen_count(&self, pen: Kind) -> usize {
        Self::herd(&self.pens, pen).len()
    }

    fn mean_feature(herd: &[Critter], feature: usize) -> f64 {
        let values: Vec<_> = herd.iter().map(|penned| penned.look[feature]).collect();
        mean(&values)
    }

    /// A critter that looks like the mean of the pen's critters.
    fn mean_critter(pens: &[Critter], pen: Kind) -> Critter {
        let herd = Self::herd(pens, pen);
        let look: Vec<_> = (0..FEATURE_COUNT)
            .map(|feature| Self::mean_feature(&herd, feature))
            .collect();
        Critter { look, kind: pen }
    }

    /// A game with the given penned critters and critter to sort; each herd looks like the mean of
    /// its pen.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn from_pens(pens: &[Critter], critter: Critter, options: Options) -> Self {
        assert!(
            pens.iter().any(|penned| penned.kind == Kind::Left),
            "both pens need at least one critter"
        );
        assert!(
            pens.iter().any(|penned| penned.kind == Kind::Right),
            "both pens need at least one critter"
        );
        let left = Self::mean_critter(pens, Kind::Left);
        let right = Self::mean_critter(pens, Kind::Right);
        let herds = HerdPair { left, right };
        let mut state = Self::start_round(herds, critter, options);
        state.pens = pens.to_vec();
        state
    }

    /// How each penned critter looks.
    fn looks(&self) -> Vec<Vec<f64>> {
        self.pens.iter().map(|penned| penned.look.clone()).collect()
    }

    /// What the shepherd says the waiting critter is, told how unusual it looks: a stray from
    /// `stray score` on, else the pen whose critters it looks like.
    fn shepherd_guess(&self, anomaly_score: f64, random: &mut impl Rng) -> Kind {
        if anomaly_score >= STRAY_SCORE {
            return Kind::Stray;
        }
        let kinds: Vec<_> = self.pens.iter().map(|penned| penned.kind).collect();
        *RandomForest::new(
            TrainingSet {
                samples: &self.looks(),
                labels: &kinds,
            },
            RandomForestOptions {
                tree_count: SHEPHERD_TREE_COUNT,
                ..RandomForestOptions::default()
            },
            random,
        )
        .prediction(&self.critter.look)
    }

    /// A point for each right answer.
    fn score_answers(&mut self, choice: Kind, guess: Kind) {
        if choice == self.critter.kind {
            self.player_score += 1;
        }
        if guess == self.critter.kind {
            self.shepherd_score += 1;
        }
    }

    /// A critter of a herd joins its pen; a stray does not.
    fn pen_critter(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        if self.critter.kind == Kind::Stray {
            return events;
        }
        self.pens.push(self.critter.clone());
        events.push(Event::Penned {
            pen: self.critter.kind,
        });
        events
    }

    /// Who has more right answers.
    fn final_status(&self) -> Status {
        if self.player_score > self.shepherd_score {
            return Status::Won;
        }
        if self.player_score < self.shepherd_score {
            return Status::Lost;
        }
        Status::Tied
    }

    /// Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, then
    /// brings the next critter or ends the game. Does nothing once the game is over.
    pub fn sort(&mut self, choice: Kind, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status != Status::Playing {
            return events;
        }
        let seen: Vec<_> = std::iter::once(self.critter.look.clone())
            .chain(self.looks())
            .collect();
        let anomaly_score = IsolationForest::new(
            &seen,
            IsolationForestOptions {
                tree_count: ISOLATION_TREE_COUNT,
                ..IsolationForestOptions::default()
            },
            random,
        )
        .anomaly_score(&self.critter.look);
        let guess = self.shepherd_guess(anomaly_score, random);
        self.shepherd_choice = Some(guess);
        events.push(Event::Sorted {
            choice,
            shepherd_choice: guess,
            kind: self.critter.kind,
            anomaly_score,
        });
        self.score_answers(choice, guess);
        events.extend(self.pen_critter());
        if self.round >= self.options.rounds {
            self.status = self.final_status();
            events.push(Event::Over {
                status: self.status,
            });
        } else {
            self.critter = Self::next_critter(&self.herds, self.options, random);
            self.round += 1;
        }
        events
    }
}
