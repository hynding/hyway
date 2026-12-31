use super::{is_plain_key, motion_fields, picture_fields, Drawn, ExpressionWriter, POINT};
use crate::hyway::page::{HywayAction, HywayDrawing, HywayDrawingTrait};
use crate::hyway::writing::drawn_expressions::stray_drawing;
use crate::hyway::writing::item_kinds::is_board;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::page::{PagePlan, PageWriter};
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{type_names, HywayCall, HywayExpression, HywayGuardWord, HywaySentence};

const DIRECTION: &str = "direction";
const DEGREES: &str = "direction degrees";

/// What each of these says of a picture that moves, as a field of its sprite.
const MOVING_TRAITS: [(HywayDrawingTrait, &str); 4] = [
    (HywayDrawingTrait::PoppingIn, "isPoppingIn: true"),
    (HywayDrawingTrait::DroppingIn, "isDroppingIn: true"),
    (HywayDrawingTrait::FadingOut, "isFadingOut: true"),
    (HywayDrawingTrait::Once, "isOnce: true"),
];

impl Drawn<'_, '_, '_> {
    fn is(&self, said: HywayDrawingTrait) -> bool {
        self.drawing.traits.contains(&said)
    }

    /// `name: value` for a value the drawing says; none for one it does not.
    fn field(&self, name: &str, value: Option<&HywayExpression>) -> Written<Option<String>> {
        let Some(value) = value else {
            return Ok(None);
        };
        let written = self.expressions.value(value, "")?;
        Ok(Some(format!("{name}: {written}")))
    }

    /// `name: condition` for a condition the drawing says.
    fn condition_field(
        &self,
        name: &str,
        condition: Option<&HywayExpression>,
    ) -> Written<Option<String>> {
        let Some(condition) = condition else {
            return Ok(None);
        };
        let holds = self
            .expressions
            .condition(condition, HywayGuardWord::When)?;
        Ok(Some(format!("{name}: {holds}")))
    }

    /// What the picture is turned by: a direction's degrees, or a number of degrees as it is.
    fn turn(&self) -> Written<Option<HywayExpression>> {
        let Some(turn) = &self.drawing.turn else {
            return Ok(None);
        };
        let type_name = type_of(self.expressions.scope, turn)?;
        if type_names::is_number(&type_name) {
            return Ok(Some(turn.clone()));
        }
        if type_name == DIRECTION {
            return Ok(Some(HywayExpression::Call(HywayCall {
                phrase: DEGREES.to_owned(),
                inputs: vec![turn.clone()],
                rules: Vec::new(),
            })));
        }
        let text = self.text;
        Err(refusal(format!(
            "hyway cannot turn a picture to what is no direction: \"{text}\""
        )))
    }

    /// How large the picture is, where the drawing says so.
    fn size(&self) -> Written<Option<String>> {
        let side = |side: &Option<HywayExpression>| {
            let side = side.as_ref();
            side.map(|side| self.expressions.value(side, ""))
                .transpose()
        };
        let (width, height) = (side(&self.drawing.wide)?, side(&self.drawing.high)?);
        Ok(match height {
            Some(height) => {
                let width = width.as_deref().unwrap_or("1");
                Some(format!("size: {{ width: {width}, height: {height} }}"))
            }
            None => width.map(|width| format!("size: {width}")),
        })
    }

    /// Where the picture is, how large it is and which way it faces.
    fn place_fields(&self) -> Written<Vec<String>> {
        let at = &self.drawing.at;
        let type_name = type_of(self.expressions.scope, at)?;
        let is_point = if self.is_guarded {
            type_names::present(&type_name) == POINT
        } else {
            type_name == POINT
        };
        if !is_point {
            let text = self.text;
            return Err(refusal(format!(
                "hyway cannot draw at what is no grid point: \"{text}\""
            )));
        }
        let mut fields = vec![format!("at: {}", self.expressions.value(at, POINT)?)];
        fields.extend(self.size()?);
        if self.is(HywayDrawingTrait::Centred) {
            let is_between = self.is(HywayDrawingTrait::Between);
            // One that is centred on a cell has the middle of it as its place.
            let name = if is_between { "isCentred" } else { "isInCell" };
            fields.push(format!("{name}: true"));
        }
        if self.is(HywayDrawingTrait::Standing) {
            fields.push("isStanding: true".to_owned());
        }
        fields.extend(self.field("turn", self.turn()?.as_ref())?);
        fields.extend(self.field("scrolledBy", self.drawing.scrolled_by.as_ref())?);
        Ok(fields)
    }

    /// How much the picture hides and what fills the blanks of its file, for one that says so.
    fn look_fields(&self) -> Written<Vec<String>> {
        let opacity = self.field("opacity", self.drawing.faded.as_ref())?;
        let mut fields: Vec<String> = opacity.into_iter().collect();
        if self.drawing.blanks.is_empty() {
            return Ok(fields);
        }
        let filled = self.drawing.blanks.iter().map(|blank| {
            let value = self.expressions.value(&blank.value, "")?;
            let name = &blank.name;
            Ok(if is_plain_key(name) {
                format!("{name}: {value}")
            } else {
                format!("\"{name}\": {value}")
            })
        });
        let filled: Vec<String> = filled.collect::<Written<_>>()?;
        fields.push(format!("blanks: {{ {} }}", filled.join(", ")));
        Ok(fields)
    }

    /// How the picture moves and what draws the eye to it.
    fn moving_fields(&self) -> Written<Vec<String>> {
        let id = self.drawing.id.as_ref();
        if let Some(id) = id {
            // It goes by a text from one scene to the next, or by a number of its own.
            let type_name = type_of(self.expressions.scope, id)?;
            if type_name != type_names::TEXT && !type_names::is_number(&type_name) {
                let text = self.text;
                return Err(refusal(format!(
                    "hyway cannot tell sliding pictures apart by what is no number: \"{text}\""
                )));
            }
        }
        let mut fields: Vec<String> = self.field("id", id)?.into_iter().collect();
        let traits = MOVING_TRAITS.iter().filter(|(said, _)| self.is(*said));
        fields.extend(traits.map(|(_, field)| (*field).to_owned()));
        fields.extend(self.condition_field("isShaking", self.drawing.shaking.as_ref())?);
        fields.extend(self.condition_field("isGlowing", self.drawing.glowing.as_ref())?);
        Ok(fields)
    }

    /// What a screen reader calls the picture; none for one that is only looked at.
    fn name_field(&self) -> Written<Option<String>> {
        let named = self.drawing.named.clone();
        self.field("name", named.map(HywayExpression::Text).as_ref())
    }

    /// What a press of the picture does and what a swipe from it does.
    fn press_fields(&self, page: &PagePlan) -> Written<Vec<String>> {
        let scope = self.expressions.scope;
        let writer = PageWriter::new(page, scope);
        let mut fields = Vec::new();
        if let Some(pressed) = &self.drawing.pressed {
            let pressed = writer.action_statement(pressed, &[])?;
            fields.push(format!("press: () => {{ {pressed} }}"));
        }
        if let Some(swiped) = &self.drawing.swiped {
            let mut directed: HywayAction = swiped.clone();
            let direction = HywayExpression::Name(DIRECTION.to_owned());
            directed.inputs.push(direction);
            let direction = (DIRECTION.to_owned(), DIRECTION.to_owned());
            let swiped =
                scope.with_locals(&[direction], || writer.action_statement(&directed, &[]))?;
            fields.push(format!("swipe: ({DIRECTION}) => {{ {swiped} }}"));
        }
        Ok(fields)
    }
}

/// A `draw` sentence as the statement that adds its picture to the `sprites` of a scene, on the
/// board of `page`. Fails outside a game's board, for a place that is no grid point, or may be
/// nothing where nothing says it is not, for a turn that is neither a direction nor a number, for
/// anything but a number to tell the picture from others by, and for whatever `picture_fields`
/// fails for.
pub fn drawing_code(
    expressions: &ExpressionWriter,
    page: Option<&PagePlan>,
    (sentence, drawing): (&HywaySentence, &HywayDrawing),
) -> Written {
    if !is_board(expressions.scope.item) {
        return Err(stray_drawing(expressions.scope, sentence));
    }
    let drawn = Drawn {
        drawing,
        text: &sentence.text,
        is_guarded: sentence.guard.is_some(),
        expressions,
    };
    let page = found(page, || "what a press does".to_owned())?;
    let mut fields = picture_fields(&drawn)?;
    fields.extend(drawn.place_fields()?);
    fields.extend(drawn.look_fields()?);
    fields.extend(drawn.moving_fields()?);
    fields.extend(motion_fields(&drawn)?);
    fields.extend(drawn.name_field()?);
    fields.extend(drawn.press_fields(page)?);
    Ok(format!("sprites.push({{ {} }});", fields.join(", ")))
}
