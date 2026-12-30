use super::quoted;
use crate::hyway::page::{HywayPicture, HywayPose};
use crate::hyway::writing::typescript::board::{is_plain_key, picture_url};
use crate::patterns::naming_conventions::camel_case;

fn pose_line(pose: &HywayPose) -> String {
    let HywayPose {
        name,
        frames,
        ticks_per_frame,
        is_looping,
    } = pose;
    let key = if is_plain_key(name) {
        name.clone()
    } else {
        quoted(name)
    };
    let frames: Vec<String> = frames.iter().map(ToString::to_string).collect();
    let frames = frames.join(", ");
    format!(
        "{key}: {{ frames: [{frames}], ticksPerFrame: {ticks_per_frame}, loop: {is_looping} }},"
    )
}

fn picture_entry(picture: &HywayPicture) -> Vec<String> {
    let (width, height) = (&picture.width, &picture.height);
    let mut lines = vec![
        format!("{}: {{", camel_case(&picture.name)),
        format!("url: \"{}\",", picture_url(&picture.name)),
        format!("size: {{ width: {width}, height: {height} }},"),
        format!("frames: {},", picture.frames),
    ];
    if picture.poses.is_empty() {
        lines.push("poses: {},".to_owned());
    } else {
        lines.push("poses: {".to_owned());
        lines.extend(picture.poses.iter().map(pose_line));
        lines.push("},".to_owned());
    }
    lines.push("},".to_owned());
    lines
}

/// The constant with what a page's `## Pictures` says of each; none for a page without one.
pub fn picture_lines(pictures: &[HywayPicture]) -> Vec<String> {
    if pictures.is_empty() {
        return Vec::new();
    }
    let mut lines = vec![
        "/** How large each picture is drawn, and which of its frames make each pose. */"
            .to_owned(),
        "const PICTURES = {".to_owned(),
    ];
    lines.extend(pictures.iter().flat_map(picture_entry));
    lines.push("} satisfies Record<string, PosedPicture>;".to_owned());
    lines
}
