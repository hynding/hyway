use cucumber::then;
use hyway_core::math::geometry::{is_rect_overlapping, Rect};

use crate::world::CoreWorld;

/// Reads a rect written as "x,y,width,height".
fn parse_rect(text: &str) -> Rect {
    let values: Vec<i32> = text
        .split(',')
        .map(|v| v.parse().expect("rect value"))
        .collect();
    Rect {
        x: values[0],
        y: values[1],
        width: values[2],
        height: values[3],
    }
}

#[then(expr = "the rects {string} and {string} should be {string}")]
fn rects_overlapping(_: &mut CoreWorld, a: String, b: String, expected: String) {
    let overlapping = is_rect_overlapping(parse_rect(&a), parse_rect(&b));
    assert_eq!(if overlapping { "overlapping" } else { "apart" }, expected);
}
