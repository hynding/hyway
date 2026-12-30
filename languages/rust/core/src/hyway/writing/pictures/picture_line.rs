/// A line that draws a picture, with the lines indented under it.
pub struct PictureLine {
    pub text: String,
    pub inner: Vec<PictureLine>,
}
