use cucumber::gherkin::Step;

/// A step's doc string without the line breaks after the opening and before the closing quotes.
pub fn docstring(step: &Step) -> &str {
    let text = step
        .docstring
        .as_deref()
        .expect("the step needs a doc string");
    let text = text.strip_prefix('\n').unwrap_or(text);
    text.strip_suffix('\n').unwrap_or(text)
}
