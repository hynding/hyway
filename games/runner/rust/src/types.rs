/// Up jumps, down slides, right shoots, left kicks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Jump,
    Slide,
    Shoot,
    Kick,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ObstacleKind {
    Hurdle,
    Beam,
    Drone,
    Brute,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Movement {
    Running,
    Jumping,
    Falling,
    Sliding,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Attack {
    None,
    Shooting,
    Kicking,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Ready,
    Playing,
    Paused,
    Lost,
}

/// Where an obstacle enters the view from.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Approach {
    Ahead,
    Behind,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Obstacle {
    pub id: u32,
    pub kind: ObstacleKind,
    /// Left edge.
    pub x: i32,
    pub defeated: bool,
    /// Ticks since it spawned or was defeated; drives animation.
    pub ticks: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Projectile {
    pub id: u32,
    pub x: i32,
    pub altitude: i32,
}

/// An action that could not run yet; retried each tick until it runs or expires.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct BufferedAction {
    pub action: Action,
    pub ticks_left: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Jump,
    Land,
    Slide,
    Shoot {
        projectile_id: u32,
    },
    Kick,
    Defeat {
        obstacle_id: u32,
        kind: ObstacleKind,
    },
    Spawn {
        obstacle_id: u32,
        kind: ObstacleKind,
    },
    Die {
        cause: ObstacleKind,
    },
}
