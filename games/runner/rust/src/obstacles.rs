use hyway_core::math::geometry::Rect;

use crate::constants::{REMOVE_MARGIN, VIEW_WIDTH};
use crate::types::{Action, Approach, Obstacle, ObstacleKind};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ObstacleSpec {
    pub width: i32,
    pub height: i32,
    /// Altitude of the obstacle's bottom edge.
    pub altitude: i32,
    pub approach: Approach,
    /// Extra speed toward the player on top of the scroll speed (ahead) or instead of it (behind).
    pub drift: i32,
    /// The action that removes it, or `None` when it can only be avoided.
    pub defeated_by: Option<Action>,
}

/// One entry per kind, and the action each one calls for:
/// jump the hurdle, slide under the beam, shoot the drone, kick the brute chasing from behind.
/// Heights are set so that only that action gets past it.
#[must_use]
pub fn obstacle_spec(kind: ObstacleKind) -> ObstacleSpec {
    match kind {
        ObstacleKind::Hurdle => ObstacleSpec {
            width: 60,
            height: 80,
            altitude: 0,
            approach: Approach::Ahead,
            drift: 0,
            defeated_by: None,
        },
        ObstacleKind::Beam => ObstacleSpec {
            width: 140,
            height: 890,
            altitude: 110,
            approach: Approach::Ahead,
            drift: 0,
            defeated_by: None,
        },
        ObstacleKind::Drone => ObstacleSpec {
            width: 90,
            height: 200,
            altitude: 60,
            approach: Approach::Ahead,
            drift: 3,
            defeated_by: Some(Action::Shoot),
        },
        ObstacleKind::Brute => ObstacleSpec {
            width: 100,
            height: 260,
            altitude: 0,
            approach: Approach::Behind,
            drift: 8,
            defeated_by: Some(Action::Kick),
        },
    }
}

/// Where an obstacle placed `offset` units into its wave starts.
pub fn obstacle_start_x(kind: ObstacleKind, offset: i32) -> i32 {
    let spec = obstacle_spec(kind);
    match spec.approach {
        Approach::Ahead => VIEW_WIDTH + offset,
        Approach::Behind => -spec.width - offset,
    }
}

impl Obstacle {
    #[must_use]
    pub fn rect(&self) -> Rect {
        let spec = obstacle_spec(self.kind);
        Rect {
            x: self.x,
            y: spec.altitude,
            width: spec.width,
            height: spec.height,
        }
    }

    /// Moves one tick: defeated obstacles and ones ahead scroll left; active chasers close in from behind.
    pub fn advance(&mut self, speed: i32) {
        let spec = obstacle_spec(self.kind);
        self.ticks += 1;
        self.x += match (self.defeated, spec.approach) {
            (true, _) => -speed,
            (false, Approach::Behind) => spec.drift,
            (false, Approach::Ahead) => -speed - spec.drift,
        };
    }

    /// Defeated or passed obstacles leave once they are well past the left edge; active chasers never do.
    #[must_use]
    pub fn is_gone(&self) -> bool {
        let spec = obstacle_spec(self.kind);
        if !self.defeated && spec.approach == Approach::Behind {
            return false;
        }
        self.x + spec.width < -REMOVE_MARGIN
    }

    #[must_use]
    pub fn is_defeatable_by(&self, action: Action) -> bool {
        !self.defeated && obstacle_spec(self.kind).defeated_by == Some(action)
    }

    pub fn defeat(&mut self) {
        self.defeated = true;
        self.ticks = 0;
    }
}
