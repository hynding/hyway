use super::{Drawn, POINT};
use crate::hyway::page::{HywayMotion, HywayMotionPlace};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayGuardWord};
use crate::patterns::naming_conventions::camel_case;

impl Drawn<'_, '_, '_> {
    /// The place a motion goes to or comes from, which may be nothing where its condition says it
    /// is not.
    fn motion_place(&self, motion: &HywayMotion, place: &HywayMotionPlace) -> Written {
        let (name, value) = match place {
            HywayMotionPlace::To(value) => ("to", value),
            HywayMotionPlace::From(value) => ("from", value),
        };
        let type_name = type_of(self.expressions.scope, value)?;
        let is_point = if motion.condition.is_some() {
            type_names::present(&type_name) == POINT
        } else {
            type_name == POINT
        };
        if !is_point {
            let (word, text) = (&motion.word, self.text);
            return Err(refusal(format!(
                "hyway cannot have a picture {word} {name} what is no grid point: \"{text}\""
            )));
        }
        Ok(format!("{name}: {}", self.expressions.value(value, POINT)?))
    }

    fn motion(&self, motion: &HywayMotion) -> Written {
        let mut fields = vec![format!("kind: \"{}\"", camel_case(&motion.word))];
        if let Some(place) = &motion.place {
            fields.push(self.motion_place(motion, place)?);
        }
        if let Some(after) = &motion.after {
            fields.push(format!("after: {}", self.expressions.value(after, "")?));
        }
        let written = format!("{{ {} }}", fields.join(", "));
        let Some(condition) = &motion.condition else {
            return Ok(written);
        };
        let holds = self
            .expressions
            .condition(condition, HywayGuardWord::When)?;
        Ok(format!("({holds}) && {written}"))
    }
}

/// What a drawn picture does by itself, as a field of its sprite; none for one that does nothing.
/// Fails for a motion to or from what is no grid point.
pub fn motion_fields(drawn: &Drawn) -> Written<Option<String>> {
    let motions = drawn.drawing.motions.iter();
    let motions: Vec<String> = motions
        .map(|motion| drawn.motion(motion))
        .collect::<Written<_>>()?;
    Ok((!motions.is_empty()).then(|| format!("motions: [{}]", motions.join(", "))))
}
