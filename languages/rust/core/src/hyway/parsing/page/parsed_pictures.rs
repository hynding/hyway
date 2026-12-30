use super::{page_entries, page_refusal, PageEntry};
use crate::hyway::page::{HywayPicture, HywayPose};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::HywayError;
use Part::{Every, Is};

/// The whole number `text` is, when it is no more than its digits.
fn whole_number(text: &str) -> Option<usize> {
    let is_plain = text.chars().all(|c| c.is_ascii_digit());
    text.parse().ok().filter(|_| is_plain)
}

/// Whether `text` is a number such as `107` or `53.5`.
fn is_measure(text: &str) -> bool {
    let is_digits = |part: &str| !part.is_empty() && part.chars().all(|c| c.is_ascii_digit());
    text.split_once('.')
        .map_or(is_digits(text), |(whole, part)| {
            is_digits(whole) && is_digits(part)
        })
}

/// Reads `6 ticks` or `1 tick`, how long each frame of a pose shows.
fn ticks(text: &str) -> Option<usize> {
    let count = text.strip_suffix(" ticks");
    whole_number(count.or_else(|| text.strip_suffix(" tick"))?)
}

/// Reads `0, 1, 2, every 6 ticks, over and over`, all but the frames being for a pose with
/// several.
fn pose(name: &str, value: &str) -> Option<HywayPose> {
    let (frames, timing) = match value.split_once(", every ") {
        Some((frames, timing)) => (frames, Some(timing)),
        None => (value, None),
    };
    let looping = timing.and_then(|timing| timing.strip_suffix(", over and over"));
    let ticks_per_frame = match looping.or(timing) {
        Some(timing) => ticks(timing)?,
        None => 0,
    };
    let frames: Vec<usize> = frames
        .split(", ")
        .map(whole_number)
        .collect::<Option<_>>()?;
    // Several frames with nothing to say how fast they go are no pose.
    (frames.len() == 1 || ticks_per_frame > 0).then(|| HywayPose {
        name: name.to_owned(),
        frames,
        ticks_per_frame: ticks_per_frame.max(1),
        is_looping: looping.is_some(),
    })
}

/// Reads `107 wide, 160 high`, which may go on with how many frames the picture has.
fn measures(value: &str) -> Option<([&str; 2], usize)> {
    let number = Every(|c| c.is_ascii_digit() || c == '.');
    let (measured, frames) = match value.strip_suffix(" frames") {
        Some(framed) => {
            let (measured, count) = framed.rsplit_once(", ")?;
            (measured, whole_number(count)?)
        }
        None => (value, 1),
    };
    let sides: [&str; 2] = captures(&[number, Is(" wide, "), number, Is(" high")], measured)?;
    sides
        .iter()
        .all(|side| is_measure(side))
        .then_some((sides, frames))
}

fn picture(entry: &PageEntry) -> Result<HywayPicture, HywayError> {
    let refusal = |entry: &PageEntry| page_refusal(&format!("{}: {}", entry.key, entry.value));
    let ([width, height], frames) = measures(entry.value).ok_or_else(|| refusal(entry))?;
    let poses: Vec<HywayPose> = page_entries(&entry.inner)?
        .iter()
        .map(|inner| pose(inner.key, inner.value).ok_or_else(|| refusal(inner)))
        .collect::<Result<_, _>>()?;
    let is_wrong = |pose: &&HywayPose| pose.frames.iter().any(|frame| *frame >= frames);
    if let Some(wrong) = poses.iter().find(is_wrong) {
        return Err(HywayError::new(format!(
            "hyway cannot find every frame of \"{}\": \"{}\" has {frames}, and the first is 0",
            wrong.name, entry.key
        )));
    }
    Ok(HywayPicture {
        name: entry.key.to_owned(),
        width: width.to_owned(),
        height: height.to_owned(),
        frames,
        poses,
    })
}

/// Reads a `## Pictures` block: how large each picture is drawn (`player: 107 wide, 160 high, 26
/// frames`) and, indented under it, the frames of each pose (`running: 0, 1, every 6 ticks, over
/// and over`). Refuses a line that is neither, and a pose with a frame the picture does not have.
pub fn parsed_pictures(text: &str) -> Result<Vec<HywayPicture>, HywayError> {
    let lines: Vec<&str> = text.split('\n').collect();
    page_entries(&lines)?.iter().map(picture).collect()
}
