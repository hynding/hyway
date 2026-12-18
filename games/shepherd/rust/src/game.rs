use std::cmp::Ordering;

use hyway_core::math::random::Rng;

use crate::critters::{herd_looks, next_critter, pen_looks, starting_pens};
use crate::shepherd::shepherd_guess;
use crate::{Critter, Event, Kind, Options, Status};

#[derive(Clone, Debug, PartialEq)]
pub struct GameState {
    pub options: Options,
    /// The look of the left and the right herd, in that order.
    pub herds: Vec<Vec<f64>>,
    /// Every critter known to be in a pen, in the order they arrived.
    pub pens: Vec<Critter>,
    /// The critter waiting to be sorted.
    pub critter: Critter,
    /// The round being played, from 1 up to the rounds option.
    pub round: usize,
    pub player_score: usize,
    pub shepherd_score: usize,
    pub status: Status,
}

impl GameState {
    /// Two herds with looks of their own, `pen_size` critters of each in its pen, and the first
    /// critter to sort.
    ///
    /// # Panics
    /// On invalid options (see [`Options::validate`]).
    pub fn new(options: Options, rng: &mut impl Rng) -> Self {
        options.validate();
        let herds = herd_looks(rng);
        let pens = starting_pens(&herds, &options, rng);
        let critter = next_critter(&herds, &options, rng);
        Self::playing(options, herds, pens, critter)
    }

    /// A game at round 1 with the given penned critters and critter to sort; each herd's look is
    /// the mean of its pen.
    ///
    /// # Panics
    /// On invalid options, or when a pen is empty ("both pens need at least one critter").
    #[must_use]
    pub fn from_pens(pens: Vec<Critter>, critter: Critter, options: Options) -> Self {
        options.validate();
        let has = |kind: Kind| pens.iter().any(|penned| penned.kind == kind);
        assert!(
            has(Kind::Left) && has(Kind::Right),
            "both pens need at least one critter"
        );
        let herds = pen_looks(&pens);
        Self::playing(options, herds, pens, critter)
    }

    #[expect(
        clippy::too_many_arguments,
        reason = "a private constructor that names each part of a fresh game"
    )]
    fn playing(
        options: Options,
        herds: Vec<Vec<f64>>,
        pens: Vec<Critter>,
        critter: Critter,
    ) -> Self {
        Self {
            options,
            herds,
            pens,
            critter,
            round: 1,
            player_score: 0,
            shepherd_score: 0,
            status: Status::Playing,
        }
    }

    /// Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, pens
    /// the critter if it belongs to a herd, then brings the next critter or ends the game. Does
    /// nothing once the game is over.
    pub fn sort(&mut self, choice: Kind, rng: &mut impl Rng) -> Vec<Event> {
        if self.status != Status::Playing {
            return Vec::new();
        }
        let kind = self.critter.kind;
        let guess = shepherd_guess(&self.pens, &self.critter.features, rng);
        let mut events = vec![Event::Sorted {
            choice,
            shepherd_choice: guess.choice,
            kind,
            anomaly_score: guess.anomaly_score,
        }];
        if let Some(pen) = kind.pen() {
            self.pens.push(self.critter.clone());
            events.push(Event::Penned { pen });
        }
        self.player_score += usize::from(choice == kind);
        self.shepherd_score += usize::from(guess.choice == kind);
        if self.round >= self.options.rounds {
            self.status = self.final_status();
            events.push(Event::Over {
                status: self.status,
            });
            return events;
        }
        self.critter = next_critter(&self.herds, &self.options, rng);
        self.round += 1;
        events
    }

    /// Who has more right answers once the last round is sorted.
    fn final_status(&self) -> Status {
        match self.player_score.cmp(&self.shepherd_score) {
            Ordering::Greater => Status::Won,
            Ordering::Less => Status::Lost,
            Ordering::Equal => Status::Tied,
        }
    }
}
