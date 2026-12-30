/// A board a game's page is written for, and how a page there makes it.
#[derive(Debug, Clone, Copy)]
pub struct PageBoard {
    /// The folder of the page, below `ui`.
    pub folder: &'static str,
    pub title: &'static str,
    /// The tag of the element it is drawn in.
    pub tag: &'static str,
    /// The type of that element.
    pub element: &'static str,
    /// The library's function that makes it.
    pub create: &'static str,
}

/// The boards a game's page is written for.
pub const PAGE_BOARDS: [PageBoard; 2] = [
    PageBoard {
        folder: "dom-elements",
        title: "DOM elements",
        tag: "div",
        element: "HTMLElement",
        create: "createElementBoard",
    },
    PageBoard {
        folder: "dom-canvas",
        title: "Canvas",
        tag: "canvas",
        element: "HTMLCanvasElement",
        create: "createCanvasBoard",
    },
];
