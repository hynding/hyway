//! Compares what a wrapping says of a library's export with how the library declares it. It reads
//! declarations and compiles nothing.

mod bracketed;
mod checked_language;
mod declared_code;
mod dialect;
mod dialect_type;
mod function_problems;
mod own_type;
mod replaced_matches;
mod rust_dialect;
mod signature;
mod top_level_parts;
mod type_problems;
mod typescript_dialect;
mod with_any_type;
mod written_call;

pub use checked_language::CheckedLanguage;
pub use declared_code::declared_code;
pub use dialect::Dialect;
pub use function_problems::{function_problems, WrappedFunction};
pub use rust_dialect::RustDialect;
pub use type_problems::type_problems;
pub use typescript_dialect::TypeScriptDialect;

use bracketed::bracketed;
use dialect_type::dialect_type;
use own_type::own_type;
use replaced_matches::replaced_matches;
use signature::{DeclaredInput, Signature};
use top_level_parts::top_level_parts;
use with_any_type::{replaced_word, with_any_type};
use written_call::{written_call, WrittenCall, WrittenInput};
