use super::ExpressionWriter;
use crate::hyway::page::HywayPicture;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayTextPart};

/// The pose a text names as it stands; `None` for one that is worked out as the page runs.
fn said_pose(pose: &HywayExpression) -> Option<String> {
    let HywayExpression::Text(parts) = pose else {
        return None;
    };
    parts
        .iter()
        .map(|part| match part {
            HywayTextPart::Words(words) => Some(words.as_str()),
            HywayTextPart::Held(_) => None,
        })
        .collect()
}

/// The name of a pose that each of the `pictures` may be in, as code. Fails for what is no text,
/// and for a pose that a picture with others does not have, where the sentence says which it is.
pub fn pose_name(
    expressions: &ExpressionWriter,
    pose: &HywayExpression,
    pictures: &[&HywayPicture],
) -> Written {
    if type_of(expressions.scope, pose)? != type_names::TEXT {
        return Err(refusal(
            "hyway cannot pose a picture as what is no text".to_owned(),
        ));
    }
    if let Some(said) = said_pose(pose) {
        let without = pictures.iter().find(|picture| {
            let mut poses = picture.poses.iter();
            !picture.poses.is_empty() && poses.all(|pose| pose.name != said)
        });
        if let Some(without) = without {
            let name = &without.name;
            return Err(refusal(format!(
                "hyway cannot find the pose \"{said}\" of \"{name}\""
            )));
        }
    }
    expressions.value(pose, type_names::TEXT)
}
