use super::{
    event_list_reader, event_readers, flat_read, flat_readers, TypeNamer, ENGINE_IMPORT,
    GAME_MODULE,
};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{
    bound_name, engine_plan, flat_inputs, game_class_name, Done, EnginePlan, FlatInput, Given,
    InputKind, Shown, ShownKind,
};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, game_type_names};
use crate::hyway::writing::typescript::{ExpressionWriter, STATE};
use crate::hyway::writing::{Game, Written};
use crate::patterns::naming_conventions::camel_case;

/// The library's readers the written code may call.
const LIBRARY_NAMES: [&str; 2] = ["getCountedItems", "getRequiredItem"];
/// What events and nested values cross in: the one number type that holds every other.
const FLAT_ARRAY: &str = "Float64Array";

/// Writes the engine over a game's Rust.
struct RustEngine<'e> {
    game: &'e Game,
    /// The game as Rust writes it, whose map names the methods of the bound class.
    bound: &'e Game,
    plan: EnginePlan<'e>,
    namer: TypeNamer<'e>,
}

/// What a method of the Rust class gives, as TypeScript sees it.
fn returned(shown: &Shown) -> String {
    let present = type_names::present(&shown.type_name);
    let name = match shown.kind {
        ShownKind::Flat => return FLAT_ARRAY.to_owned(),
        ShownKind::Choice | ShownKind::OptionalChoice => "string",
        _ if present == type_names::YES_OR_NO => "boolean",
        _ => "number",
    };
    if type_names::is_optional(&shown.type_name) {
        format!("{name} | undefined")
    } else {
        name.to_owned()
    }
}

/// The value of a host's input that a flat input is: a number of its shape, or all of it.
fn handed(flat: &FlatInput) -> String {
    let mut path = vec![camel_case(&flat.given.input.name)];
    let number = flat.number.into_iter();
    path.extend(number.flat_map(|number| number.path.iter().map(|name| camel_case(name))));
    path.join(".")
}

impl RustEngine<'_> {
    /// A value read from the Rust class's method of the same name.
    fn asked(&self, shown: &Shown) -> String {
        let call = format!("game.{}()", bound_name(&shown.name, self.bound));
        let word = (self.namer)(type_names::present(&shown.type_name));
        match shown.kind {
            ShownKind::Flat => {
                let read = flat_read(self.game, &shown.type_name, self.namer);
                format!("getFlatValue({call}, (next) => {read})")
            }
            ShownKind::Plain => call,
            ShownKind::OptionalPlain => format!("{call} ?? null"),
            ShownKind::Choice => format!("{call} as {word}"),
            ShownKind::OptionalChoice => format!("({call} as {word} | undefined) ?? null"),
        }
    }

    fn done(&self, done: &Done) -> String {
        let taken = done.host_inputs();
        let taken = taken.map(|given| camel_case(&given.input.name));
        let taken = taken.collect::<Vec<_>>().join(", ");
        let given = flat_inputs(done).iter().map(handed).collect::<Vec<_>>();
        let name = bound_name(done.name, self.bound);
        let call = format!("game.{name}({})", given.join(", "));
        let start = format!("{}: ({taken}) =>", camel_case(done.name));
        match done.gives {
            Given::Events => {
                let events = self.plan.reported.map_or("", |events| &events.phrase);
                let reader = event_list_reader(&(self.namer)(events));
                format!("{start} {reader}({call}),")
            }
            Given::Answer => format!("{start} {call},"),
            Given::Nothing | Given::KeptEvents => format!("{start} {{\n{call};\n}},"),
        }
    }

    /// One method of the bound class for a thing the engine does.
    fn done_shape(&self, done: &Done) -> String {
        let taken = flat_inputs(done).into_iter().map(|flat| {
            let is_word = matches!(flat.given.kind, InputKind::Choice);
            let type_name = if is_word { "string" } else { "number" };
            format!("{}: {type_name}", camel_case(&flat.name))
        });
        let taken = taken.collect::<Vec<_>>().join(", ");
        let given = match done.gives {
            Given::Events => FLAT_ARRAY,
            Given::Answer => "boolean",
            Given::Nothing | Given::KeptEvents => "void",
        };
        format!("{}({taken}): {given};", bound_name(done.name, self.bound))
    }

    /// The bound class as an interface: its snapshot, and a method per thing it does or works out.
    fn shape(&self) -> String {
        let class_name = game_class_name(self.game);
        let does = self.plan.does.iter().map(|done| self.done_shape(done));
        let asked = self.plan.asked.iter().map(|shown| {
            let name = bound_name(&shown.name, self.bound);
            format!("{name}(): {};", returned(shown))
        });
        let mut lines = vec![
            format!(
                "/** Shape of the wasm-bindgen `{class_name}` class (see `rust/src/wasm.rs`). */"
            ),
            "export interface RustGame {".to_owned(),
            format!("snapshot(): {FLAT_ARRAY};"),
        ];
        lines.extend(does.chain(asked));
        lines.push("}".to_owned());
        lines.join("\n")
    }

    fn engine(&self) -> String {
        let shows = self.plan.shows.iter().map(|shown| {
            let read = flat_read(self.game, &shown.type_name, self.namer);
            format!("{}: {read},", camel_case(&shown.name))
        });
        let shows = shows.collect::<Vec<_>>().join("\n");
        let does = self.plan.does.iter().map(|done| self.done(done));
        let asked = self.plan.asked.iter().map(|shown| {
            let value = self.asked(shown);
            format!("{}: () => {value},", camel_case(&shown.name))
        });
        let members = does.chain(asked).collect::<Vec<_>>().join("\n");
        format!(
            "/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {{
return {{
snapshot: (): Snapshot =>
getFlatValue(game.snapshot(), (next) => ({{
{shows}
}})),
{members}
}};
}}"
        )
    }

    fn imports(&self, code: &str) -> String {
        let types = game_type_names(self.game, code, self.namer);
        let types: Vec<String> = types.into_iter().collect();
        let library = LIBRARY_NAMES.into_iter();
        let library = library.filter(|name| code.contains(&format!("{name}(")));
        let library: Vec<&str> = library.collect();
        let mut lines = Vec::new();
        if !library.is_empty() {
            let library = library.join(", ");
            lines.push(format!("import {{ {library} }} from \"hyway/core\";"));
        }
        if !types.is_empty() {
            let types = types.join(", ");
            lines.push(format!("import type {{ {types} }} from \"{GAME_MODULE}\";"));
        }
        lines.push(ENGINE_IMPORT.to_owned());
        lines.join("\n")
    }
}

/// The engine a renderer drives, over a game's Rust as its WebAssembly bindings give it: the shape of
/// the bound class, and an engine that turns its flat values back into the game's own. `game` is the
/// game as TypeScript writes it and `bound` as Rust does.
pub fn rust_engine_code(game: &Game, bound: &Game) -> Written {
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, STATE, STATE);
    let namer: TypeNamer = &|phrase| expressions.type_name(phrase);
    let writer = RustEngine {
        game,
        bound,
        plan: engine_plan(game)?,
        namer,
    };
    let mut blocks = flat_readers(game, &writer.plan, namer)?;
    if let Some(events) = writer.plan.reported {
        blocks.extend(event_readers(game, events, namer));
    }
    blocks.extend([writer.shape(), writer.engine()]);
    blocks.insert(0, writer.imports(&blocks.join("\n")));
    Ok(block_text(&blocks))
}
