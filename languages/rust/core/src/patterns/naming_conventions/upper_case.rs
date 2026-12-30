/// `name` with every letter a capital. Its words stay as they are: `user-id` is `USER-ID`.
#[must_use]
pub fn upper_case(name: &str) -> String {
    name.to_uppercase()
}
