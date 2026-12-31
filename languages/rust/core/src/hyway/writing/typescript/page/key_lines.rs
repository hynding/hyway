use super::actions::Handed;
use super::PageWriter;
use crate::hyway::page::HywayPageKey;
use crate::hyway::writing::{found, refusal, Written};

/// The name that stands for the arrow keys, WASD and swipes at once.
const ARROWS: &str = "arrows";
/// The name that stands for where the arrow keys and WASD point as they are held.
const HELD_ARROWS: &str = "arrows held";
/// The names that stand for one arrow key, its letter and the swipe that way.
const DIRECTIONS: [&str; 4] = ["up", "down", "left", "right"];
/// What the page has for a key that points a way.
const DIRECTION: Handed = Handed {
    name: "direction",
    type_name: "direction",
};
/// What the page has for keys that are held.
const HELD: Handed = Handed {
    name: "held",
    type_name: "vector",
};
const KEY_CODES: [(&str, &str); 4] = [
    ("space", "Space"),
    ("enter", "Enter"),
    ("escape", "Escape"),
    ("backspace", "Backspace"),
];

/// The `KeyboardEvent.code` of a key a page names. Fails for a key hyway has no name for.
fn key_code(name: &str) -> Written {
    if name.len() == 1 && name.starts_with(|c: char| c.is_ascii_lowercase()) {
        return Ok(format!("Key{}", name.to_ascii_uppercase()));
    }
    let code = KEY_CODES.iter().find(|(key, _)| *key == name);
    let (_, code) = found(code, || format!("the key \"{name}\""))?;
    Ok((*code).to_owned())
}

/// What a function that takes `handed` takes: the snapshot too where a key has a guard to read.
fn taken(handed: Handed, keys: &[&HywayPageKey]) -> String {
    let name = handed.name;
    if keys.iter().any(|key| key.does.guard.is_some()) {
        format!("{name}, snapshot")
    } else {
        name.to_owned()
    }
}

/// Refuses a page that says in more than one of these `ways` what the arrow keys do.
fn refuse_other_arrows(ways: [&[&HywayPageKey]; 3]) -> Written<()> {
    let mut named = ways.iter().filter_map(|keys| keys.first());
    match (named.next(), named.next()) {
        (Some(one), Some(other)) => Err(refusal(format!(
            "hyway cannot have \"{}\" and \"{}\" as keys",
            one.name, other.name
        ))),
        _ => Ok(()),
    }
}

impl PageWriter<'_> {
    /// What each way the player may point does, for a page that names some of them.
    fn pointing_lines(&self, pointed: &[&HywayPageKey]) -> Written<Vec<String>> {
        let mut lines = vec![
            format!("onDirection: ({}) => {{", taken(DIRECTION, pointed)),
            "switch (direction) {".to_owned(),
        ];
        for key in pointed {
            let statement = self.guarded_statement(&key.does, &[])?;
            lines.push(format!("case \"{}\": {statement} break;", key.name));
        }
        let mut idle = DIRECTIONS.to_vec();
        idle.retain(|way| pointed.iter().all(|key| key.name != *way));
        lines.extend(idle.iter().map(|way| format!("case \"{way}\":")));
        if !idle.is_empty() {
            lines.push("break;".to_owned());
        }
        lines.extend(["}".to_owned(), "},".to_owned()]);
        Ok(lines)
    }

    /// A key and what it does, and the condition under which it can be pressed where it has one.
    fn press_line(&self, key: &HywayPageKey) -> Written {
        let can_press = match &key.does.guard {
            Some(guard) => {
                let condition = self.expressions.condition(&guard.condition, guard.word)?;
                format!("canPress: (snapshot) => {condition}, ")
            }
            None => String::new(),
        };
        let press = self.action_statement(&key.does.action, &[])?;
        let code = key_code(&key.name)?;
        Ok(format!(
            "{{ code: \"{code}\", {can_press}press: () => {{ {press} }} }},"
        ))
    }

    /// What the page's keys do, and the arrow keys, their letters and swipes where it names them.
    /// Fails for a page that names the arrows in two ways: together, held or one by one.
    pub(super) fn key_lines(&self) -> Written<Vec<String>> {
        let keys = self.plan.page.keys.iter();
        let (arrows, others): (Vec<_>, Vec<_>) = keys.partition(|key| key.name == ARROWS);
        let is_held = |key: &&HywayPageKey| key.name == HELD_ARROWS;
        let (held, others): (Vec<_>, Vec<_>) = others.into_iter().partition(is_held);
        let is_pointing = |key: &&HywayPageKey| DIRECTIONS.contains(&key.name.as_str());
        let (pointed, pressed): (Vec<_>, Vec<_>) = others.into_iter().partition(is_pointing);
        refuse_other_arrows([&arrows, &held, &pointed])?;
        let mut lines = vec!["keys: [".to_owned()];
        for key in pressed {
            lines.push(self.press_line(key)?);
        }
        lines.push("],".to_owned());
        for (name, handed, keys) in [
            ("onDirection", DIRECTION, &arrows),
            ("onHeldArrows", HELD, &held),
        ] {
            for key in keys {
                let statement = self.guarded_statement(&key.does, &[handed])?;
                let taken = taken(handed, keys);
                lines.push(format!("{name}: ({taken}) => {{ {statement} }},"));
            }
        }
        if !pointed.is_empty() {
            lines.extend(self.pointing_lines(&pointed)?);
        }
        Ok(lines)
    }
}
