use super::parsing::HywayReader;
use super::{HywayError, HywayFile};

/// A hyway file's title, description, items, scenarios, steps, engine and layout. A sentence the
/// reader does not know yet is read as `Unknown`.
///
/// # Errors
/// A `HywayError` for fields or a layout that are not laid out as YAML, and for an engine that
/// reports anything but events.
pub fn parsed_hyway(text: &str) -> Result<HywayFile, HywayError> {
    HywayReader::default().read_file(text)
}
