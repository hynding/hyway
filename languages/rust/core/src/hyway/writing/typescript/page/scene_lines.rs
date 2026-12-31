use super::actions::Handed;
use super::PageWriter;
use crate::hyway::page::{HywayDrawing, HywayDrawingTrait};
use crate::hyway::writing::item_kinds::is_constant;
use crate::hyway::writing::sentences::all_sentences;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::item_writer::board_lines;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{
    type_names, HywayExpression, HywayGuardWord, HywaySentence, HywaySentenceKind as Kind,
};

/// What a picture that moves by itself is said to do.
const MOVING_TRAITS: [HywayDrawingTrait; 3] = [
    HywayDrawingTrait::PoppingIn,
    HywayDrawingTrait::DroppingIn,
    HywayDrawingTrait::FadingOut,
];

/// The one motion that never ends.
const ENDLESS: &str = "breathing";

/// What the page has for pointing at the board.
const PLACE: Handed = Handed {
    name: "at",
    type_name: "vector",
};

fn is_moving(sentence: &HywaySentence) -> bool {
    let Kind::Draw(drawing) = &sentence.kind else {
        return false;
    };
    drawing.id.is_some()
        || drawing.shaking.is_some()
        || drawing.glowing.is_some()
        || MOVING_TRAITS
            .iter()
            .any(|said| drawing.traits.contains(said))
}

/// Whether a picture that is drawn once goes away by itself, and is only looked at meanwhile.
fn is_passing(sentence: &HywaySentence, drawing: &HywayDrawing) -> bool {
    let mut motions = drawing.motions.iter();
    motions.any(|motion| motion.word != ENDLESS)
        && drawing.pressed.is_none()
        && drawing.swiped.is_none()
        && !is_moving(sentence)
}

impl PageWriter<'_> {
    fn refuse_wrong_once(&self, sentences: &[&HywaySentence]) -> Written<()> {
        for sentence in sentences {
            let Kind::Draw(drawing) = &sentence.kind else {
                continue;
            };
            if !drawing.traits.contains(&HywayDrawingTrait::Once) {
                continue;
            }
            let text = &sentence.text;
            if !self.plan.is_reading_events() {
                return Err(refusal(format!(
                    "hyway cannot draw a picture once on a page that reads no events: \"{text}\""
                )));
            }
            if !is_passing(sentence, drawing) {
                return Err(refusal(format!(
                    "hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: \"{text}\""
                )));
            }
        }
        Ok(())
    }

    /// One side of the board, `width` or `height`, as the engine shows it or the page itself says.
    fn side(&self, name: &str) -> Written {
        let is_shown = self
            .plan
            .engine
            .shows
            .iter()
            .any(|shown| shown.name == name);
        let is_own = self.plan.file.items.iter().any(|item| item.phrase == name);
        if !is_shown && !is_own {
            return Err(refusal(format!(
                "hyway cannot size the board: the engine does not show its {name}"
            )));
        }
        let side = HywayExpression::Name(name.to_owned());
        let item = self.scope.game.items.get(name);
        let is_number = type_names::is_number(&type_of(self.scope, &side)?);
        if !is_number && !item.is_some_and(is_constant) {
            return Err(refusal(format!(
                "hyway cannot size the board: its {name} is no number"
            )));
        }
        Ok(format!("{name}: {}", self.expressions.value(&side, "")?))
    }

    fn refuse_wrong_board(&self) -> Written<()> {
        let sentences = all_sentences(&self.plan.file.board);
        let is_drawing = |sentence: &HywaySentence| {
            matches!(
                sentence.kind,
                Kind::Let { .. } | Kind::Draw(_) | Kind::Unknown
            )
        };
        if let Some(other) = sentences.iter().find(|sentence| !is_drawing(sentence)) {
            let text = &other.text;
            return Err(refusal(format!(
                "hyway cannot write \"{text}\" in a board, which only draws"
            )));
        }
        let moving = sentences.iter().find(|sentence| is_moving(sentence));
        match moving.filter(|_| self.plan.page.moving.is_none()) {
            Some(moving) => Err(refusal(format!(
                "hyway cannot move a picture on a page that does not say how long it takes with \"moving\": \"{}\"",
                moving.text
            ))),
            None => self.refuse_wrong_once(&sentences),
        }
    }

    /// The constant that says how long a picture moves; none for a page where none does.
    fn moving_lines(&self) -> Vec<String> {
        let Some(moving) = &self.plan.page.moving else {
            return Vec::new();
        };
        let far = if moving.is_per_cell {
            "over one cell"
        } else {
            "to another cell, however far"
        };
        vec![
            format!("/** How long a picture takes to slide {far}, in milliseconds. */"),
            format!("const SLIDE_MS = {};", moving.ms),
            String::new(),
        ]
    }

    /// What says how long each slide takes, among what `getScene` returns.
    fn slide_entry(&self) -> Written {
        let Some(moving) = &self.plan.page.moving else {
            return Ok(String::new());
        };
        let slide = if moving.is_per_cell {
            "(cells) => cells * SLIDE_MS"
        } else {
            "() => SLIDE_MS"
        };
        let Some(condition) = &moving.condition else {
            return Ok(format!(", getSlideMs: {slide}"));
        };
        let holds = self
            .expressions
            .condition(condition, HywayGuardWord::When)?;
        Ok(format!(", getSlideMs: {holds} ? {slide} : null"))
    }

    /// What the player's pointing at the board does, among what `getScene` returns.
    fn point_entry(&self) -> Written {
        let Some(pointing) = &self.plan.page.pointing else {
            return Ok(String::new());
        };
        let statement = self.guarded_statement(pointing, &[PLACE])?;
        Ok(format!(", point: (at) => {{ {statement} }}"))
    }

    /// The function that gives a snapshot's scene, from the game's `## Board`, below how long a
    /// slide takes. Fails for a sentence that does more than draw, for a picture that moves on a
    /// page which does not say how long, for one drawn once that nothing takes away, and when
    /// neither the engine shows nor the page defines the board's `width` or `height`.
    pub(super) fn scene_lines(&self) -> Written<Vec<String>> {
        self.refuse_wrong_board()?;
        let hands = self.taken_hands(&self.plan.board_actions());
        let snapshot = self.snapshot_type();
        let mut lines = self.moving_lines();
        lines.extend([
            "/** What the board shows of a snapshot, back to front. */".to_owned(),
            format!("function getScene(snapshot: {snapshot}{hands}): BoardScene {{"),
            "  const sprites: BoardSprite[] = [];".to_owned(),
        ]);
        lines.extend(board_lines(self.plan, self.scope)?);
        let mut scene = format!(
            "size: {{ {}, {} }}",
            self.side("width")?,
            self.side("height")?
        );
        let margin = &self.plan.page.margin;
        if !margin.is_empty() {
            scene.extend([", margin: ", margin]);
        }
        scene.push_str(", sprites");
        scene.push_str(&self.slide_entry()?);
        if self.plan.is_reading_events() {
            scene.push_str(", moment: snapshot.events");
        }
        scene.push_str(&self.point_entry()?);
        lines.push(format!("  return {{ {scene} }};"));
        lines.push("}".to_owned());
        Ok(lines)
    }
}
