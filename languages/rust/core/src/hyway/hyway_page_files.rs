use super::writing::look::page_styles;
use super::writing::typescript::page::{
    page_code, page_html, refuse_unknown_pictures, start_code, PagePlan, PAGE_BOARDS,
};
use super::writing::Game;
use super::{HywayError, HywayLanguage, HywaySources, HywayWrittenFile};

fn page_file(path: String, text: String) -> HywayWrittenFile {
    HywayWrittenFile { path, text }
}

/// The files a game's `## Page` writes, by their path in the game's folder: `ui/page.ts`,
/// `ui/styles.css` when it has a `## Look`, and in each board's folder below `ui` an `index.html`, a
/// `typescript.ts` and a `rust.ts`. None for a game whose files have no page. `name` is the game's
/// folder name, which its Rust module goes by.
///
/// # Errors
/// A `HywayError` for a page that asks for what the engine does not have, or shows a picture that
/// the game's files, which draw others, do not, or that hyway cannot write yet.
pub fn hyway_page_files(
    sources: &HywaySources,
    name: &str,
) -> Result<Vec<HywayWrittenFile>, HywayError> {
    let game = Game::new(sources, HywayLanguage::TypeScript)?;
    let Some(plan) = PagePlan::new(&game)? else {
        return Ok(Vec::new());
    };
    refuse_unknown_pictures((plan.file, plan.page), &game.topics)?;
    let module = format!("game_{}", name.replace('-', "_"));
    let mut files = vec![page_file("ui/page.ts".to_owned(), page_code(&plan)?)];
    if let Some(look) = &plan.file.look {
        files.push(page_file(
            "ui/styles.css".to_owned(),
            page_styles(&plan, look)?,
        ));
    }
    for board in &PAGE_BOARDS {
        let folder = format!("ui/{}", board.folder);
        let html = page_html(&plan, board)?;
        files.push(page_file(format!("{folder}/index.html"), html));
        for language in [HywayLanguage::TypeScript, HywayLanguage::Rust] {
            let start = start_code(&plan, language, (board, &module))?;
            let path = format!("{folder}/{}.ts", language.name());
            files.push(page_file(path, start));
        }
    }
    Ok(files)
}
