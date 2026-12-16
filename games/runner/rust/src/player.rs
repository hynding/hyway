use hyway_core::math::geometry::Rect;

use crate::constants::{
    FAST_FALL_VELOCITY, GRAVITY, JUMP_VELOCITY, KICK_HEIGHT, KICK_REACH, KICK_TICKS, MUZZLE_HEIGHT,
    PLAYER_HEIGHT, PLAYER_WIDTH, PLAYER_X, SHOOT_TICKS, SLIDE_TICKS, SLIDING_HEIGHT,
    SLIDING_MUZZLE_HEIGHT,
};
use crate::types::{Attack, Event, Movement};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Player {
    pub altitude: i32,
    /// Vertical speed; positive is up.
    pub velocity: i32,
    pub movement: Movement,
    /// Ticks since `movement` last changed; drives animation.
    pub movement_ticks: u32,
    pub slide_ticks_left: u32,
    pub attack: Attack,
    /// Ticks since `attack` started.
    pub attack_ticks: u32,
}

impl Default for Player {
    fn default() -> Self {
        Self {
            altitude: 0,
            velocity: 0,
            movement: Movement::Running,
            movement_ticks: 0,
            slide_ticks_left: 0,
            attack: Attack::None,
            attack_ticks: 0,
        }
    }
}

fn attack_ticks(attack: Attack) -> u32 {
    match attack {
        Attack::None => 0,
        Attack::Shooting => SHOOT_TICKS,
        Attack::Kicking => KICK_TICKS,
    }
}

impl Player {
    #[must_use]
    pub fn is_airborne(&self) -> bool {
        self.altitude > 0 || self.velocity > 0
    }

    fn set_movement(&mut self, movement: Movement) {
        if movement != self.movement {
            self.movement = movement;
            self.movement_ticks = 0;
        }
    }

    /// Starts a jump from the ground (also out of a slide); false when already in the air.
    pub fn jump(&mut self) -> bool {
        if self.is_airborne() {
            return false;
        }
        self.velocity = JUMP_VELOCITY;
        self.slide_ticks_left = 0;
        self.set_movement(Movement::Jumping);
        true
    }

    /// Starts or extends a slide on the ground; false in the air.
    pub fn slide(&mut self) -> bool {
        if self.is_airborne() {
            return false;
        }
        self.slide_ticks_left = SLIDE_TICKS;
        self.set_movement(Movement::Sliding);
        true
    }

    /// Speeds up the fall so a slide pressed in the air lands sooner.
    pub fn fast_fall(&mut self) {
        self.velocity = self.velocity.min(-FAST_FALL_VELOCITY);
    }

    /// Starts an attack; false while another attack is still running.
    pub fn attack(&mut self, attack: Attack) -> bool {
        if self.attack != Attack::None {
            return false;
        }
        self.attack = attack;
        self.attack_ticks = 0;
        true
    }

    fn step_attack(&mut self) {
        if self.attack == Attack::None {
            return;
        }
        self.attack_ticks += 1;
        if self.attack_ticks >= attack_ticks(self.attack) {
            self.attack = Attack::None;
            self.attack_ticks = 0;
        }
    }

    fn step_air(&mut self) -> Option<Event> {
        let altitude = self.altitude + self.velocity;
        if altitude <= 0 {
            self.altitude = 0;
            self.velocity = 0;
            self.set_movement(Movement::Running);
            return Some(Event::Land);
        }
        self.altitude = altitude;
        self.velocity -= GRAVITY;
        self.set_movement(if self.velocity > 0 {
            Movement::Jumping
        } else {
            Movement::Falling
        });
        None
    }

    fn step_ground(&mut self) {
        if self.movement != Movement::Sliding {
            return;
        }
        self.slide_ticks_left = self.slide_ticks_left.saturating_sub(1);
        if self.slide_ticks_left == 0 {
            self.set_movement(Movement::Running);
        }
    }

    /// Advances physics and timers by one tick.
    pub fn step(&mut self) -> Option<Event> {
        self.movement_ticks += 1;
        let event = if self.is_airborne() {
            self.step_air()
        } else {
            self.step_ground();
            None
        };
        self.step_attack();
        event
    }

    #[must_use]
    pub fn rect(&self) -> Rect {
        let height = if self.movement == Movement::Sliding {
            SLIDING_HEIGHT
        } else {
            PLAYER_HEIGHT
        };
        Rect {
            x: PLAYER_X,
            y: self.altitude,
            width: PLAYER_WIDTH,
            height,
        }
    }

    /// Area behind the player that a kick hits, while kicking.
    #[must_use]
    pub fn kick_rect(&self) -> Rect {
        Rect {
            x: PLAYER_X - KICK_REACH,
            y: self.altitude,
            width: KICK_REACH + PLAYER_WIDTH / 2,
            height: KICK_HEIGHT,
        }
    }

    /// Altitude a shot leaves at.
    #[must_use]
    pub fn muzzle_altitude(&self) -> i32 {
        let height = if self.movement == Movement::Sliding {
            SLIDING_MUZZLE_HEIGHT
        } else {
            MUZZLE_HEIGHT
        };
        self.altitude + height
    }
}
