/// The lines that draw an icon that comes with hyway, by the word after `icon` in its picture's
/// name; `None` for one hyway does not have. `{colour}` is the one the game asks for it in.
pub fn icon_lines(name: &str) -> Option<&'static [&'static str]> {
    Some(match name {
        "restart" => &["path M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5, lined {colour}, 2.4 thick"],
        "pause" => &[
            "box at 6 across, 4 down, 4 wide, 16 high, 1 round, filled {colour}",
            "box at 14 across, 4 down, 4 wide, 16 high, 1 round, filled {colour}",
        ],
        "play" => &["path M7 4l13 8-13 8z, filled {colour}"],
        "hint" => &[
            "path M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z, lined {colour}, 2.2 thick",
        ],
        "new level" => &["path M5 12h12M13 6l6 6-6 6, lined {colour}, 2.4 thick"],
        "trophy" => &[
            "path M7 3h10v5a5 5 0 0 1-10 0z, filled {colour}",
            "path M5 4H2v2a4 4 0 0 0 4 4V8a2 2 0 0 1-1-2zM19 4h3v2a4 4 0 0 1-4 4V8a2 2 0 0 0 1-2z, filled {colour}",
            "path M11 13h2v4h3v3H8v-3h3z, filled {colour}",
        ],
        // The eyes and teeth are holes, so what lies under the skull is their colour.
        "skull" => &[
            "path M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.3 3 5.4V19h10v-3.6c1.8-1.1 3-2.8 3-5.4a8 8 0 0 0-8-8zM7 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM13 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM10 15h1v3h-1zM13 15h1v3h-1z, filled {colour}, pierced",
        ],
        _ => return None,
    })
}
