use super::{
    parsed_engine, parsed_fields, parsed_heading, parsed_icons, parsed_inks, parsed_layout,
    parsed_logic, parsed_look, parsed_page, parsed_pictures, parsed_rows, parsed_steps,
    parsed_wraps,
};
use crate::data_formats::markdown::{parsed_markdown, MarkdownBlock};
use crate::hyway::page::{HywayArtwork, HywayArtworkPicture};
use crate::hyway::{HywayError, HywayFile, HywayItem};

const SCENARIO_STARTS: [&str; 4] = ["Scenario", "Background", "Rule", "@"];
const LOGIC_STARTS: [&str; 4] = ["Where", "Providing", "But", "Then"];
const LAYOUT: &str = "Layout";
const ENGINE: &str = "Engine";
const STEPS: &str = "Steps";
/// The section that says what a page shows and does.
const PAGE: &str = "Page";
/// The section that draws a page's board.
const BOARD: &str = "Board";
/// The section that lists the frames of a page's pictures.
const PICTURES: &str = "Pictures";
/// The section that says how a page's parts look.
const LOOK: &str = "Look";
/// The section that names what the shapes of pictures are often said to be.
const INKS: &str = "Inks";
/// The section that asks for icons of hyway's own.
const ICONS: &str = "Icons";
/// The kind of an item that draws a picture, and the section its lines are read as.
const PICTURE: &str = "&";
const WRAPS: &str = "Wraps";
/// The kind of an item whose block is a table: the rows of a constant list.
const CONSTANT: &str = "=";

/// Reads a hyway file one Markdown block at a time.
#[derive(Default)]
pub struct HywayReader {
    file: HywayFile,
    /// The latest heading that starts no item, or the phrase of the item it starts.
    section: String,
    /// What the blocks being read are part of.
    place: Place,
    /// Whether no block has followed the latest heading yet: prose there is a description.
    is_describing: bool,
}

/// What a chunk of an indented block goes on with.
#[derive(Default, Clone, PartialEq, Eq)]
enum Open {
    /// Nothing: it stands alone.
    #[default]
    Nothing,
    /// The latest scenario.
    Scenario,
    /// The item's code in the language of this name.
    Native(String),
}

/// Whether blocks belong to the latest item, and what the chunk before opened.
#[derive(Default)]
struct Place {
    is_in_item: bool,
    open: Open,
}

/// The runs of lines in `text` with no blank line in them.
fn chunks(text: &str) -> impl Iterator<Item = &str> {
    text.split("\n\n")
        .map(|chunk| chunk.trim_start_matches('\n'))
        .filter(|chunk| !chunk.is_empty())
}

fn is_scenario_start(chunk: &str) -> bool {
    SCENARIO_STARTS.iter().any(|start| chunk.starts_with(start))
}

fn is_logic(chunk: &str) -> bool {
    LOGIC_STARTS.iter().any(|start| {
        let rest = chunk.strip_prefix(start);
        rest.is_some_and(|rest| !rest.starts_with(|c: char| c.is_ascii_alphanumeric() || c == '_'))
    })
}

/// The language whose name in bold is all that `line` holds: what follows is that language's code.
fn native_language(line: &str) -> Option<&str> {
    let language = line.strip_prefix("**")?.strip_suffix("**")?;
    let is_word = language.chars().all(|c| c.is_ascii_alphanumeric());
    (is_word && !language.is_empty()).then_some(language)
}

impl HywayReader {
    /// The file `text` holds.
    pub fn read_file(mut self, text: &str) -> Result<HywayFile, HywayError> {
        for block in &parsed_markdown(text).blocks {
            match block {
                MarkdownBlock::Heading { level, text, .. } => self.read_heading(text, *level),
                MarkdownBlock::Paragraph { text, .. } => self.read_description(text),
                MarkdownBlock::Code { text, .. } => self.read_code(text)?,
            }
        }
        Ok(self.file)
    }

    /// The item whose heading came last; `None` under a heading that starts none.
    fn item(&mut self) -> Option<&mut HywayItem> {
        let items = self.file.items.last_mut();
        items.filter(|_| self.place.is_in_item)
    }

    /// A heading with a kind starts an item; any other heading names the section that follows.
    fn read_heading(&mut self, text: &str, level: usize) {
        let item = parsed_heading(text);
        self.section = item
            .as_ref()
            .map_or_else(|| text.to_owned(), |item| item.phrase.clone());
        if level == 1 {
            self.file.title.clone_from(&self.section);
        }
        self.is_describing = true;
        let is_picture = item.as_ref().is_some_and(|item| item.kind == PICTURE);
        self.place.is_in_item = item.is_some() && !is_picture;
        if is_picture {
            let name = std::mem::replace(&mut self.section, PICTURE.to_owned());
            let lines = Vec::new();
            let picture = HywayArtworkPicture { name, lines };
            self.artwork().pictures.push(picture);
        } else {
            self.file.items.extend(item);
        }
    }

    /// What the file says of the game's pictures, from now on if nothing has yet.
    fn artwork(&mut self) -> &mut HywayArtwork {
        self.file.artwork.get_or_insert_with(HywayArtwork::default)
    }

    /// Prose under a heading. After an item's first block it is documentation only.
    fn read_description(&mut self, text: &str) {
        let is_describing = self.is_describing;
        let lines = text.split('\n').map(ToOwned::to_owned);
        if let Some(item) = self.item() {
            if is_describing {
                item.description.extend(lines);
            }
        } else if self.section == self.file.title {
            self.file.description.extend(lines);
        }
    }

    fn read_code(&mut self, text: &str) -> Result<(), HywayError> {
        self.is_describing = false;
        self.place.open = Open::Nothing;
        for chunk in chunks(text) {
            if !self.is_native_read(chunk) {
                self.read_chunk(chunk)?;
            }
        }
        Ok(())
    }

    /// Keeps a chunk that starts with a language's name in bold as the item in that language, and
    /// with it the chunks that follow in the same block, which its blank lines parted from it.
    /// Says whether the chunk was kept.
    fn is_native_read(&mut self, chunk: &str) -> bool {
        let mut lines = chunk.split('\n').map(ToOwned::to_owned).peekable();
        let started = lines.peek().and_then(|line| native_language(line));
        let started = started.map(ToOwned::to_owned);
        let open = self.place.open.clone();
        let Some(item) = self.item() else {
            return false;
        };
        if let Some(language) = started {
            let code = lines.skip(1).collect();
            item.native.insert(language.clone(), code);
            self.place.open = Open::Native(language);
            return true;
        }
        let Open::Native(language) = open else {
            return false;
        };
        let code = item.native.entry(language).or_default();
        code.push(String::new());
        code.extend(lines);
        true
    }

    /// One run of indented lines with no blank line in it.
    fn read_chunk(&mut self, chunk: &str) -> Result<(), HywayError> {
        let is_scenario = is_scenario_start(chunk);
        // An outline's examples follow its steps after a blank line.
        if self.place.open == Open::Scenario && chunk.starts_with(char::is_whitespace) {
            if let Some(scenario) = self.file.scenarios.last_mut() {
                scenario.push_str("\n\n");
                scenario.push_str(chunk);
            }
            return Ok(());
        }
        self.place.open = if is_scenario {
            Open::Scenario
        } else {
            Open::Nothing
        };
        if self.is_section_read(chunk)? {
            return Ok(());
        }
        if let Some(item) = self.item().filter(|_| !is_scenario) {
            return read_item_chunk(item, chunk);
        }
        self.file.scenarios.push(chunk.to_owned());
        Ok(())
    }

    /// Reads a chunk under one of the headings that have a block of their own. Says whether it
    /// stands under one.
    fn is_section_read(&mut self, chunk: &str) -> Result<bool, HywayError> {
        match self.section.as_str() {
            LAYOUT => {
                let layout = parsed_layout(chunk)?;
                self.file.topics = layout.topics;
                self.file.names = layout.names;
                self.file.features = layout.features;
                self.file.types = layout.types;
            }
            ENGINE => self.file.engine = Some(parsed_engine(chunk)?),
            STEPS => self.file.steps.extend(parsed_steps(chunk)),
            PAGE => self.file.page = Some(parsed_page(chunk)?),
            BOARD => {
                let lines: Vec<&str> = chunk.split('\n').collect();
                self.file.board.extend(parsed_logic(&lines).sentences);
            }
            PICTURES => self.file.pictures.extend(parsed_pictures(chunk)?),
            LOOK => self.file.look = Some(parsed_look(chunk)?),
            INKS => self.artwork().inks.extend(parsed_inks(chunk)?),
            ICONS => self.artwork().icons.extend(parsed_icons(chunk)?),
            PICTURE => {
                if let Some(picture) = self.artwork().pictures.last_mut() {
                    picture.lines.extend(chunk.split('\n').map(str::to_owned));
                }
            }
            _ => return Ok(false),
        }
        Ok(true)
    }
}

fn read_item_chunk(item: &mut HywayItem, chunk: &str) -> Result<(), HywayError> {
    let lines: Vec<&str> = chunk.split('\n').collect();
    if is_logic(chunk) {
        let logic = parsed_logic(&lines);
        item.inputs = logic.inputs;
        item.provides = logic.provides;
        item.provided_as = logic.provided_as;
        item.sentences = logic.sentences;
    } else if lines[0] == WRAPS {
        item.wraps = parsed_wraps(&lines[1..]);
    } else if item.kind == CONSTANT {
        item.rows = parsed_rows(&lines);
    } else if lines[0] != STEPS {
        item.fields = parsed_fields(chunk)?;
    }
    Ok(())
}
