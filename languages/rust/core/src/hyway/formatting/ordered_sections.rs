use super::{read_heading, Section};

/// The sections that follow a file's items, in their order.
const LAST_SECTIONS: [&str; 5] = ["Layout", "Engine", "Steps", "Scenarios", "Notes"];
const ITEM_LEVEL: usize = 2;

/// Where a section stands in its file.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum SectionPlace {
    Title,
    Item,
    Last(usize),
}

/// The place of a section; `None` for one that has none.
fn section_place(section: &Section) -> Option<SectionPlace> {
    let heading = section.heading.as_ref();
    let Some(heading) = heading.filter(|heading| heading.level >= ITEM_LEVEL) else {
        return Some(SectionPlace::Title);
    };
    if heading.level > ITEM_LEVEL {
        return None;
    }
    let item = read_heading(&heading.text);
    if !item.kind.is_empty() {
        return Some(SectionPlace::Item);
    }
    let mut last = LAST_SECTIONS.iter();
    let place = last.position(|section| *section == item.phrase)?;
    Some(SectionPlace::Last(place))
}

/// A file's sections with its items first, then its layout, engine, steps, scenarios and notes. A
/// file with a section that has no place among these keeps the order it has.
pub fn ordered_sections(mut sections: Vec<Section>) -> Vec<Section> {
    if sections
        .iter()
        .all(|section| section_place(section).is_some())
    {
        sections.sort_by_key(section_place);
    }
    sections
}
