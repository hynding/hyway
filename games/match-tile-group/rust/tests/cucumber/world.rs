use cucumber::World;
use game_match_tile_group::{Event, GameState, Options, Rng, SeededRng};

/// The random source of a scenario: seeded, or a script of values that repeats.
#[derive(Debug)]
pub enum TestRng {
    Seeded(SeededRng),
    Scripted { values: Vec<f64>, next: usize },
}

impl Default for TestRng {
    fn default() -> Self {
        TestRng::Seeded(SeededRng::new(0))
    }
}

impl Rng for TestRng {
    fn next_f64(&mut self) -> f64 {
        match self {
            TestRng::Seeded(rng) => rng.next_f64(),
            TestRng::Scripted { values, next } => {
                let value = values[*next % values.len()];
                *next += 1;
                value
            }
        }
    }
}

/// Scenario state for the match tile group steps: the game under test and the events of the last swap.
#[derive(Debug, Default, World)]
pub struct MatchTileGroupWorld {
    pub options: Options,
    pub rng: TestRng,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
}

impl MatchTileGroupWorld {
    pub fn game(&self) -> &GameState {
        self.state
            .as_ref()
            .expect("no game: add a step that creates the board or a new game")
    }
}
