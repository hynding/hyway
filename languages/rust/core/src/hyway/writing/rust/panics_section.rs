const REFUSED: &str = "When its input is refused, with the message that says why.";
const UNFIT: &str = "When a number does not fit in the type it is turned into.";

fn is_refusing(line: &str) -> bool {
    let code = line.trim_start();
    code.starts_with("assert!(") || code.starts_with("panic!(")
}

fn is_converting(line: &str) -> bool {
    line.split_once("::try_from(")
        .is_some_and(|(_, rest)| rest.contains(".expect(\"the number fits"))
}

/// The `# Panics` section of a Rust method's documentation, as doc comment lines that follow its
/// `description`: empty unless one of the method's `lines` refuses an input or turns a number into
/// a type that may not hold it.
pub fn panics_section(lines: &[String], description: &[String]) -> Vec<String> {
    let refused = lines
        .iter()
        .any(|line| is_refusing(line))
        .then_some(REFUSED);
    let unfit = lines
        .iter()
        .any(|line| is_converting(line))
        .then_some(UNFIT);
    let reasons: Vec<_> = refused.into_iter().chain(unfit).collect();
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
