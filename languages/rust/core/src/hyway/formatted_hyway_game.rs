use super::formatting::{hyway_place, shortened_hyway, vocabulary, HywayPlace};
use super::{formatted_hyway, HywayError, HywayWrittenFile};

/// The hyway files of one game as `hyway format` writes them, in their order: each as
/// `formatted_hyway` does, and its logic and steps in the short forms that only the whole game and the
/// `wrappings` it may call can tell are safe. A page and a game's pictures are not shortened.
///
/// # Errors
/// A `HywayError` when a file cannot be read.
pub fn formatted_hyway_game(
    files: &[HywayWrittenFile],
    wrappings: &[String],
) -> Result<Vec<HywayWrittenFile>, HywayError> {
    let is_shortened = |file: &HywayWrittenFile| {
        !matches!(
            hyway_place(&file.path),
            HywayPlace::Page | HywayPlace::Pictures
        )
    };
    let mut formatted: Vec<_> = files
        .iter()
        .map(|HywayWrittenFile { path, text }| HywayWrittenFile {
            path: path.clone(),
            text: formatted_hyway(text, path),
        })
        .collect();
    let own = formatted.iter().filter(|file| is_shortened(file));
    let own: Vec<String> = own.map(|file| file.text.clone()).collect();
    let wrappings = wrappings.iter().map(|text| formatted_hyway(text, ""));
    let vocabulary = vocabulary(&own, &wrappings.collect::<Vec<_>>())?;
    for file in &mut formatted {
        if is_shortened(file) {
            file.text = shortened_hyway(&file.text, &vocabulary);
        }
    }
    Ok(formatted)
}
