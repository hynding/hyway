const WRAPPINGS: &str = "languages/hyway/";

/// What the place of a hyway file says the file is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayPlace {
    Wrapping,
    Area,
    Game,
    Page,
    Pictures,
    Topic,
}

impl HywayPlace {
    /// What front matter calls it.
    pub const fn name(self) -> &'static str {
        match self {
            Self::Wrapping => "wrapping",
            Self::Area => "area",
            Self::Game => "game",
            Self::Page => "page",
            Self::Pictures => "pictures",
            Self::Topic => "topic",
        }
    }
}

/// What a hyway file is by its `path` from the project's root.
pub fn hyway_place(path: &str) -> HywayPlace {
    let name = path.rsplit('/').next().unwrap_or(path);
    let is_wrapping = path.starts_with(WRAPPINGS);
    match name {
        "index.hyway" if is_wrapping => HywayPlace::Area,
        _ if is_wrapping => HywayPlace::Wrapping,
        "game.hyway" => HywayPlace::Game,
        "page.hyway" => HywayPlace::Page,
        "pictures.hyway" => HywayPlace::Pictures,
        _ => HywayPlace::Topic,
    }
}
