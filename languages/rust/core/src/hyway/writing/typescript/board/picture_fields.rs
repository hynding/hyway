use super::{picture_path, picture_url, pose_name, sized_picture, Drawn};
use crate::hyway::page::HywayPicture;
use crate::hyway::writing::expressions::held_parts;
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayTextPart};

/// Stands for a number in a picture's name while the name is made a file's.
const HELD: &str = "000";

/// What `## Pictures` says of what a drawing shows.
struct Sized<'g> {
    /// How the code reaches it.
    path: String,
    /// All it may be.
    pictures: Vec<&'g HywayPicture>,
}

impl<'g> Drawn<'_, '_, 'g> {
    /// The pictures called by the words of a choice, for a drawing that names its picture by one.
    fn chosen(&self) -> Written<Option<Sized<'g>>> {
        let [HywayTextPart::Held(name)] = self.drawing.picture.as_slice() else {
            return Ok(None);
        };
        let scope = self.expressions.scope;
        let choice = scope.game.items.get(&type_of(scope, name)?);
        let Some(choice) = choice.filter(|item| item.kind == CHOICE) else {
            return Ok(None);
        };
        let words = choice.fields.iter();
        let pictures = words.map(|word| sized_picture(scope.game, &word.name));
        Ok(Some(Sized {
            path: format!("PICTURES[{}]", self.expressions.value(name, "")?),
            pictures: pictures.collect::<Written<_>>()?,
        }))
    }

    /// The name of the picture, with `held` in place of each value in it.
    fn picture_name(&self, held: &str) -> String {
        let parts = self.drawing.picture.iter();
        parts
            .map(|part| match part {
                HywayTextPart::Words(words) => words.as_str(),
                HywayTextPart::Held(_) => held,
            })
            .collect()
    }

    /// What `## Pictures` says of the drawing's picture; `None` for one it does not have.
    fn sized(&self) -> Written<Option<Sized<'g>>> {
        if let Some(chosen) = self.chosen()? {
            return Ok(Some(chosen));
        }
        if !held_parts(&self.drawing.picture).is_empty() {
            return Ok(None);
        }
        let name = self.picture_name("");
        let picture = sized_picture(self.expressions.scope.game, &name).ok();
        Ok(picture.map(|picture| Sized {
            path: picture_path(&name),
            pictures: vec![picture],
        }))
    }

    /// Where the picture is loaded from, with the numbers in its name in place:
    /// `tile-${tile.value}.svg`.
    fn url(&self) -> Written {
        let numbers = held_parts(&self.drawing.picture);
        if numbers.is_empty() {
            return Ok(format!("\"{}\"", picture_url(&self.picture_name(""))));
        }
        for number in &numbers {
            if !type_names::is_number(&type_of(self.expressions.scope, number)?) {
                let text = self.text;
                return Err(refusal(format!(
                    "hyway cannot name a picture by what is no number: \"{text}\""
                )));
            }
        }
        // Each number is a word of the name until the name is a file's.
        let named = picture_url(&self.picture_name(HELD));
        let mut words = named.split(HELD);
        let mut url = words.next().unwrap_or_default().to_owned();
        for (number, words) in numbers.into_iter().zip(words) {
            url.extend(["${", &self.expressions.value(number, "")?, "}", words]);
        }
        Ok(format!("`{url}`"))
    }

    /// Which frame of a picture shows, where its file has several or the drawing poses it.
    fn frame(&self, Sized { path, pictures }: &Sized) -> Written<Option<String>> {
        if let Some(posed) = &self.drawing.posed {
            let pose = pose_name(self.expressions, &posed.pose, pictures)?;
            let ticks = self.expressions.value(&posed.ticks, "")?;
            return Ok(Some(format!(
                "frame: getPosedFrame({path}, {pose}, {ticks})"
            )));
        }
        let is_framed = pictures.iter().any(|picture| picture.frames > 1);
        Ok(is_framed.then(|| format!("frame: {{ index: 0, count: {path}.frames }}")))
    }
}

/// What a sprite shows, as its fields: where the picture is loaded from, and for one that a page's
/// `## Pictures` has, how large it is unless the drawing says so, and which frame of it shows. Fails
/// for what is no number nor choice in the picture's name, for a choice with a word that is not
/// under `## Pictures`, and for the pose of a picture that is not there either.
pub fn picture_fields(drawn: &Drawn) -> Written<Vec<String>> {
    let drawing = drawn.drawing;
    let Some(sized) = drawn.sized()? else {
        if drawing.posed.is_some() {
            let text = drawn.text;
            return Err(refusal(format!(
                "hyway cannot pose what is not under \"## Pictures\": \"{text}\""
            )));
        }
        return Ok(vec![format!("url: {}", drawn.url()?)]);
    };
    let path = &sized.path;
    let mut fields = vec![format!("url: {path}.url")];
    if drawing.wide.is_none() && drawing.high.is_none() {
        fields.push(format!("size: {path}.size"));
    }
    fields.extend(drawn.frame(&sized)?);
    Ok(fields)
}
