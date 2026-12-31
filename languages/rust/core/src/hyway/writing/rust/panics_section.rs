/// Whether a line of code may panic for some reason.
type IsCause = fn(&str) -> bool;

const REFUSED: &str = "When its input is refused, with the message that says why.";
const UNFIT: &str = "When a number does not fit in the type it is turned into.";
const LAST: &str = "When a list whose last item it reads is empty.";

fn is_refusing(line: &str) -> bool {
    let code = line.trim_start();
    code.starts_with("assert!(") || code.starts_with("panic!(")
}

fn is_converting(line: &str) -> bool {
    line.split_once("::try_from(")
        .is_some_and(|(_, rest)| rest.contains(".expect(\"the number fits"))
}

fn is_reading_last(line: &str) -> bool {
    line.contains(".expect(\"the list has an item\")")
}

/// The `# Panics` section of a Rust method's documentation, as doc comment lines that follow its
/// `description`: empty unless one of the method's `lines` refuses an input, turns a number into a
/// type that may not hold it, or reads the last item of a list it makes.
pub fn panics_section(lines: &[String], description: &[String]) -> Vec<String> {
    let causes: [(IsCause, &str); 3] = [
        (is_refusing, REFUSED),
        (is_converting, UNFIT),
        (is_reading_last, LAST),
    ];
    let reasons: Vec<_> = causes
        .iter()
        .filter(|(is_cause, _)| lines.iter().any(|line| is_cause(line)))
        .map(|(_, reason)| reason)
        .collect();
    if reasons.is_empty() {
        return Vec::new();
    }
    let reasons = reasons.iter().map(|reason| format!("/// {reason}"));
    let gap = (!description.is_empty()).then(|| "///".to_owned());
    gap.into_iter()
        .chain(["/// # Panics".to_owned(), "///".to_owned()])
        .chain(reasons)
        .collect()
}
