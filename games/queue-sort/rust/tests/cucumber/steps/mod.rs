mod board;
mod game;
mod solver;
mod turn;

use std::panic::{catch_unwind, AssertUnwindSafe};

/// The panic message of `action`, which must panic. The closure only reads owned values.
pub fn panic_message<T>(action: impl FnOnce() -> T) -> String {
    let panic = catch_unwind(AssertUnwindSafe(action))
        .map(|_| ())
        .expect_err("the action did not fail");
    panic
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| panic.downcast_ref::<&str>().map(ToString::to_string))
        .expect("a text panic message")
}
