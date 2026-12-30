//! The hyway command over the Rust toolchain: `hyway check`, `hyway build` and `hyway format`. The
//! library reads and writes text; what reads and writes files and runs formatters is here.

mod build_result;
mod check_result;
mod command_result;
mod export_source;
mod format_result;
mod laid_out_file;
mod library_exports;
mod project;

use std::io::{self, Write};
use std::process::ExitCode;

use command_result::{command_result, CommandResult};

fn main() -> io::Result<ExitCode> {
    let words: Vec<String> = std::env::args().skip(1).collect();
    let CommandResult { lines, is_failed } = command_result(&words, &std::env::current_dir()?);
    writeln!(io::stdout(), "{}", lines.join("\n"))?;
    Ok(ExitCode::from(u8::from(is_failed)))
}
