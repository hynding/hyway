use std::collections::BTreeSet;

use crate::hyway::page::{HywayDrawing, HywayPage};
use crate::hyway::writing::pictures::picture_names;
use crate::hyway::writing::sentences::all_sentences;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{replaced_matches, HywayFile, HywaySentenceKind, HywayTextPart};
use crate::patterns::naming_conventions::hyphenated_case;

/// Stands for any number in a picture's name.
const HELD: &str = "0";

/// A picture a page shows.
struct Shown {
    /// Its name, with a 0 for each number that is worked out as the page runs.
    name: String,
    is_numbered: bool,
    /// What a refusal calls it.
    description: String,
}

impl Shown {
    fn named(name: &str) -> Self {
        Self {
            name: name.to_owned(),
            is_numbered: false,
            description: format!("the picture \"{name}\""),
        }
    }

    /// What the `draw` sentence `text` shows; `None` for a choice's word alone, each of which
    /// `## Pictures` has.
    fn drawn(drawing: &HywayDrawing, text: &str) -> Option<Self> {
        let is_held = |part: &HywayTextPart| matches!(part, HywayTextPart::Held(_));
        let parts = drawing.picture.iter().map(|part| match part {
            HywayTextPart::Words(words) => words.as_str(),
            HywayTextPart::Held(_) => HELD,
        });
        let name: String = parts.collect();
        if !drawing.picture.iter().any(is_held) {
            return Some(Self::named(&name));
        }
        (drawing.picture.len() > 1).then(|| Self {
            name,
            is_numbered: true,
            description: format!("a picture that \"{text}\" can draw"),
        })
    }
}

/// A file's name with a 0 in place of each number.
fn numberless(name: &str) -> String {
    replaced_matches(name, |_, rest| {
        let end = rest.find(|character: char| !character.is_ascii_digit());
        let length = end.unwrap_or(rest.len());
        (length > 0).then(|| (length, HELD.to_owned()))
    })
}

fn button_pictures(page: &HywayPage) -> impl Iterator<Item = Shown> + '_ {
    page.buttons.iter().flat_map(|button| {
        let name = &button.name;
        let icon = Shown {
            description: format!("the picture \"icon {name}\" of the button \"{name}\""),
            ..Shown::named(&format!("icon {name}"))
        };
        let instead = button.instead.as_ref();
        std::iter::once(icon).chain(instead.map(|instead| Shown::named(&instead.picture)))
    })
}

/// Every picture the page's file shows, in the order a refusal looks for them.
fn shown_pictures(file: &HywayFile, page: &HywayPage) -> Vec<Shown> {
    let rows = page.overlay.iter().flat_map(|overlay| &overlay.rows);
    let cards = page.guide.iter().flat_map(|guide| &guide.cards);
    let beside = rows
        .map(|row| &row.picture)
        .chain(cards.map(|card| &card.picture));
    let beside = beside.filter(|picture| !picture.is_empty());
    let sized = file.pictures.iter().map(|picture| &picture.name);
    let drawn = all_sentences(&file.board).into_iter();
    let drawn = drawn.filter_map(|sentence| match &sentence.kind {
        HywaySentenceKind::Draw(drawing) => Shown::drawn(drawing, &sentence.text),
        _ => None,
    });
    let named = beside.chain(sized).map(|name| Shown::named(name));
    button_pictures(page).chain(named).chain(drawn).collect()
}

/// Refuses a picture the `page` of `file` shows that none of the game's `topics` draws. A game
/// whose pictures are drawn by hand may show any. A picture with numbers in its name is there when
/// one is called the same but for the numbers.
pub fn refuse_unknown_pictures(
    (file, page): (&HywayFile, &HywayPage),
    topics: &[HywayFile],
) -> Written<()> {
    let mut artworks = topics.iter().filter_map(|topic| topic.artwork.as_ref());
    let Some(first) = artworks.next() else {
        return Ok(());
    };
    let artworks = std::iter::once(first).chain(artworks);
    let names = artworks.flat_map(picture_names);
    let drawn: BTreeSet<String> = names.map(|name| hyphenated_case(&name)).collect();
    let numbered: BTreeSet<String> = drawn.iter().map(|name| numberless(name)).collect();
    let is_unknown = |shown: &Shown| {
        let wanted = hyphenated_case(&shown.name);
        if shown.is_numbered {
            !numbered.contains(&numberless(&wanted))
        } else {
            !drawn.contains(&wanted)
        }
    };
    match shown_pictures(file, page).into_iter().find(is_unknown) {
        None => Ok(()),
        Some(Shown { description, .. }) => Err(refusal(format!("hyway cannot find {description}"))),
    }
}
