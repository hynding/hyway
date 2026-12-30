use super::{PageBoard, PagePlan, DEFAULTS};
use crate::hyway::writing::engine::game_class_name;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{type_names, HywayLanguage};
use crate::patterns::naming_conventions::camel_case;

const OPTIONS: &str = "options";

/// What a file imports beside the library, the statements before its engine, and the engine.
#[derive(Default)]
struct EngineStart {
    imports: Vec<String>,
    lines: Vec<String>,
    engine: String,
}

/// The engine of a TypeScript game with what the written code calls `given`.
fn typescript_start(plan: &PagePlan, given: &str) -> EngineStart {
    let random = if plan.engine.random_type.is_empty() {
        ""
    } else {
        ", Math.random"
    };
    EngineStart {
        imports: vec![
            "import { createTypeScriptEngine } from \"../engine-typescript.ts\";".to_owned(),
        ],
        lines: Vec::new(),
        engine: format!("createTypeScriptEngine({given}{random})"),
    }
}

/// The engine of the Rust game in `module` with what the written code calls `given`.
fn rust_start(plan: &PagePlan, given: &str, module: &str) -> EngineStart {
    let name = game_class_name(plan.game);
    let seed = plan.engine.seeded.map(|_| "Date.now() >>> 0".to_owned());
    let options = plan.engine.options.iter().map(|option| {
        let value = format!("{given}.{}", camel_case(&option.name));
        // The bindings of a Rust game take no null.
        if type_names::is_optional(&option.type_name) {
            format!("{value} ?? undefined")
        } else {
            value
        }
    });
    let values: Vec<String> = seed.into_iter().chain(options).collect();
    EngineStart {
        imports: vec![
            format!("import init, {{ {name} }} from \"../wasm/{module}.js\";"),
            "import { createRustEngine } from \"../engine-rust.ts\";".to_owned(),
        ],
        lines: vec!["await init();".to_owned()],
        engine: format!("createRustEngine(new {name}({}))", values.join(", ")),
    }
}

/// What the page makes each game's engine with, for a page with settings. The Rust game stops for
/// good at options it refuses, so the TypeScript one looks at them first and says what is wrong.
fn engine_maker(plan: &PagePlan, language: HywayLanguage, engine: &str) -> String {
    if !engine.contains(OPTIONS) {
        return format!("() => {engine}");
    }
    if language == HywayLanguage::TypeScript {
        return format!("({OPTIONS}) => {engine}");
    }
    let checked = typescript_start(plan, OPTIONS).engine;
    format!(
        "({OPTIONS}) => {{
// The TypeScript game says what is wrong with options that stop the Rust one for good.
{checked};
return {engine};
}}"
    )
}

/// What takes the options a page's address sets: its imports and statement; none for a page
/// without.
fn address_start(plan: &PagePlan) -> Written<EngineStart> {
    let address = &plan.page.address;
    if address.is_empty() || plan.is_settings_address() {
        return Ok(EngineStart::default());
    }
    if !plan.page.settings.is_empty() {
        return Err(refusal(
            "hyway cannot take some options from the address of a page with settings: say \"address: settings\"",
        ));
    }
    let mut names = Vec::new();
    for name in address {
        let mut options = plan.engine.options.iter();
        let option = found(options.find(|taken| taken.name == *name), || {
            format!("\"{name}\" among the options of the engine")
        })?;
        names.push(format!("\"{}\"", camel_case(&option.name)));
    }
    let names = names.join(", ");
    let numbers = format!("getAddressNumbers(location.search, [{names}])");
    Ok(EngineStart {
        imports: vec![
            "import { getAddressNumbers } from \"hyway/web/pages/getAddressNumbers\";".to_owned(),
        ],
        lines: vec![format!(
            "const {OPTIONS} = {{ ...{DEFAULTS}, ...{numbers} }};"
        )],
        engine: String::new(),
    })
}

/// What the file imports but for the page itself: what makes its board, `create`, and what the
/// address and the engine need.
fn start_imports(create: &str, address: &EngineStart, start: &EngineStart) -> Vec<String> {
    let mut lines = vec![
        format!("import {{ {create} }} from \"hyway/web/boards/{create}\";"),
        "import { getRequiredElement } from \"hyway/web/dom-helpers/getRequiredElement\";"
            .to_owned(),
    ];
    lines.extend(address.imports.iter().cloned());
    lines.push("import { startGamePage } from \"hyway/web/pages/startGamePage\";".to_owned());
    let is_naming = |line: &String| line.contains(DEFAULTS);
    if address.lines.iter().any(is_naming) || is_naming(&start.engine) {
        lines.push(format!(
            "import {{ {DEFAULTS} }} from \"../../typescript/src/index.ts\";"
        ));
    }
    lines.extend(start.imports.iter().cloned());
    lines
}

/// The file a page loads to play the game of one language on one board: with the options it has by
/// default, changed by the page's address where the page says so, or, for a page with settings,
/// with those the page asks each game for. `module` is the name of the game's Rust module
/// (`game_snake`). Fails for an address that sets what is no option of the engine, or does on a
/// page with settings.
pub fn start_code(
    plan: &PagePlan,
    language: HywayLanguage,
    (board, module): (&PageBoard, &str),
) -> Written {
    let is_set = !plan.page.settings.is_empty();
    let is_rust = language == HywayLanguage::Rust;
    let address = address_start(plan)?;
    let given = if is_set || !address.lines.is_empty() {
        OPTIONS
    } else {
        DEFAULTS
    };
    let start = if is_rust {
        rust_start(plan, given, module)
    } else {
        typescript_start(plan, given)
    };
    let PageBoard {
        create, element, ..
    } = board;
    let mut lines = start_imports(create, &address, &start);
    if is_set && is_rust {
        lines.extend(typescript_start(plan, given).imports);
    }
    lines.extend([
        "import { getPage } from \"../page.ts\";".to_owned(),
        String::new(),
    ]);
    lines.extend(start.lines);
    lines.extend(address.lines);
    let engine = if is_set {
        engine_maker(plan, language, &start.engine)
    } else {
        lines.push(format!("const engine = {};", start.engine));
        "engine".to_owned()
    };
    lines.extend([
        format!("const board = {create}(getRequiredElement(\"board\", {element}));"),
        format!("startGamePage(getPage({engine}), board);"),
        String::new(),
    ]);
    Ok(lines.join("\n"))
}
