use crate::hyway::{HywayEngine, HywayEngineName, HywayError};

const EVENTS: &str = "events";

/// One line of an engine block: `key: value`, or a key alone.
struct EngineLine<'t> {
    is_inner: bool,
    key: &'t str,
    value: &'t str,
}

fn engine_line(line: &str) -> EngineLine<'_> {
    let text = line.trim_start_matches(' ');
    let (key, value) = text.split_once(':').unwrap_or((text, ""));
    EngineLine {
        is_inner: text.len() < line.len(),
        key,
        value: value.trim_start_matches(' '),
    }
}

/// What the line that is not indented and starts with `label` says; "" when there is none.
fn value<'t>(lines: &[EngineLine<'t>], label: &str) -> &'t str {
    lines
        .iter()
        .find(|line| !line.is_inner && line.key == label)
        .map_or("", |line| line.value)
}

/// The lines indented under the line that is `label` alone, as names and what they stand for.
fn names(lines: &[EngineLine], label: &str) -> Vec<HywayEngineName> {
    lines
        .iter()
        .skip_while(|line| line.is_inner || line.key != label)
        .skip(1)
        .take_while(|line| line.is_inner)
        .map(|line| HywayEngineName {
            name: line.key.to_owned(),
            source: if line.value.is_empty() {
                line.key.to_owned()
            } else {
                line.value.to_owned()
            },
        })
        .collect()
}

/// Whether the engine reports: `reports: events`, the one thing there is to report.
fn is_reporting(reported: &str) -> Result<bool, HywayError> {
    match reported {
        "" => Ok(false),
        EVENTS => Ok(true),
        other => Err(HywayError::new(format!(
            "hyway cannot report \"{other}\" through an engine: only events"
        ))),
    }
}

/// Reads an engine block: `options` (names parted by commas), `random` (a phrase),
/// `reports: events`, and under `shows` and `does` one line each of `name` or
/// `name: what it stands for`.
pub fn parsed_engine(text: &str) -> Result<HywayEngine, HywayError> {
    let lines: Vec<EngineLine> = text.split('\n').map(engine_line).collect();
    let options = value(&lines, "options");
    Ok(HywayEngine {
        options: options
            .split(',')
            .map(|option| option.trim_start().to_owned())
            .filter(|option| !option.is_empty())
            .collect(),
        random: value(&lines, "random").to_owned(),
        is_reporting: is_reporting(value(&lines, "reports"))?,
        shows: names(&lines, "shows"),
        does: names(&lines, "does"),
    })
}
