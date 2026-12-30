use crate::hyway::type_names;

/// How a yes or no name may start so that it reads as a question.
const QUESTIONS: [&str; 4] = ["is ", "has ", "can ", "should "];

/// The words a language spells a name by, for a name a sentence introduces: a yes or no that does
/// not read as a question gains `is` (`eating` becomes `is eating`), as the naming rules ask.
pub fn local_words(name: &str, type_name: &str) -> String {
    let is_question = QUESTIONS.iter().any(|start| name.starts_with(start));
    if type_name != type_names::YES_OR_NO || is_question {
        name.to_owned()
    } else {
        format!("is {name}")
    }
}
