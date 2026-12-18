use cucumber::{then, when};
use game_queue_sort::Event;

use crate::parsing::{event_name, format_item};
use crate::world::QueueSortWorld;

#[when(expr = "I pour queue {int} into queue {int}")]
fn pour(world: &mut QueueSortWorld, from: usize, to: usize) {
    world.events = world.game_mut().pour(from - 1, to - 1);
}

#[when(expr = "I select queue {int}")]
fn select_queue(world: &mut QueueSortWorld, queue: usize) {
    world.events = world.game_mut().select_queue(queue - 1);
}

#[when("I undo")]
fn undo(world: &mut QueueSortWorld) {
    world.events = world.game_mut().undo();
}

#[when("I restart")]
fn restart(world: &mut QueueSortWorld) {
    world.game_mut().restart();
    world.events.clear();
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut QueueSortWorld, names: String) {
    let actual: Vec<&str> = world.events.iter().map(event_name).collect();
    assert_eq!(actual.join(","), names);
}

#[then(expr = "the last pour should move {int} of {string}")]
fn last_pour(world: &mut QueueSortWorld, count: usize, letter: String) {
    let last = world.game().history.last().expect("a pour");
    assert_eq!(last.count, count);
    assert_eq!(format_item(last.item), letter);
}

#[then(expr = "queue {int} should be selected")]
fn queue_selected(world: &mut QueueSortWorld, queue: usize) {
    assert_eq!(world.game().selected, Some(queue - 1));
}

#[then("no queue should be selected")]
fn no_queue_selected(world: &mut QueueSortWorld) {
    assert_eq!(world.game().selected, None);
}

#[then(expr = "the selected run should be {int} items")]
fn selected_run(world: &mut QueueSortWorld, count: usize) {
    let selected = world.events.iter().find_map(|event| match event {
        Event::Select { count, .. } => Some(*count),
        _ => None,
    });
    assert_eq!(selected, Some(count));
}
