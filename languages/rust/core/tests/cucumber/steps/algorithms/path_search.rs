use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::data_structures::grids::GridSize;
use hyway_core::data_structures::queues::PriorityQueue;
use hyway_core::search::paths::{
    a_star_search, beam_search, breadth_first_search, depth_first_search, greedy_best_first_search,
    grid_path, iterative_deepening_search, lowest_costs, uniform_cost_search, GridRoute,
    SearchGraph, SearchResult, WeightedEdge,
};

use super::parsing::rounded_text;
use crate::steps::machine_learning::parsing::{panic_message, parse_list, parse_numbers};
use crate::steps::open_path::{parse_points, points_text};
use crate::world::{join, AlgorithmsState, CoreWorld};

const DEFAULT_MAX_VISITS: usize = 1000;

/// Runs the search a step names, such as "A*" or "beam of 2".
fn search(state: &AlgorithmsState, name: &str, (start, goal): (usize, usize)) -> SearchResult {
    let graph = SearchGraph {
        node_count: state.edges.len(),
        start,
        edges: |node: usize| state.edges[node].clone(),
        is_goal: |node| node == goal,
    };
    let estimate = |node: usize| state.rows[0][node];
    let (kind, setting) = name
        .split_once(" of ")
        .or_else(|| name.split_once(" within "))
        .map_or((name, None), |(kind, setting)| (kind, Some(setting)));
    let setting = setting.map(|text| text.parse().expect("the setting is a whole number"));
    match kind {
        "breadth first" => breadth_first_search(&graph),
        "depth first" => depth_first_search(&graph),
        "uniform cost" => uniform_cost_search(&graph),
        "greedy best first" => greedy_best_first_search(&graph, estimate),
        "A*" => a_star_search(&graph, estimate),
        "beam" => beam_search(&graph, estimate, setting.expect("a beam has a width")),
        "iterative deepening" => {
            iterative_deepening_search(&graph, estimate, setting.unwrap_or(DEFAULT_MAX_VISITS))
        }
        other => panic!("unknown search {other:?}"),
    }
}

fn found_grid_path(map: &[String], start: &str, goal: &str) -> String {
    let route = GridRoute {
        size: GridSize {
            width: map[0].len(),
            height: map.len(),
        },
        start: parse_points(start)[0],
        goal: parse_points(goal)[0],
    };
    let path = grid_path(&route, |point| {
        let row = &map[usize::try_from(point.y).expect("a row is not negative")];
        let cell = row.as_bytes()[usize::try_from(point.x).expect("a column is not negative")];
        (cell != b'#').then(|| f64::from(cell - b'0'))
    });
    path.map_or("none".into(), |points| points_text(&points))
}

#[given("the weighted edges")]
fn weighted_edges(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let whole = |text: &str| -> usize { text.parse().expect("a node is a whole number") };
    let rows = table.rows[1..].iter();
    let edges: Vec<(usize, WeightedEdge)> = rows
        .map(|row| {
            let cost = row[2].parse().expect("a cost is a number");
            let node = whole(&row[1]);
            (whole(&row[0]), WeightedEdge { node, cost })
        })
        .collect();
    let last = edges.iter().map(|(from, edge)| edge.node.max(*from)).max();
    let mut leaving = vec![Vec::new(); last.expect("the table has edges") + 1];
    for (from, edge) in edges {
        leaving[from].push(edge);
    }
    world.algorithms.edges = leaving;
}

#[given(expr = "the estimates {string}")]
fn estimates(world: &mut CoreWorld, numbers: String) {
    world.algorithms.rows = vec![parse_numbers(&numbers)];
}

#[when(expr = "I search for a path from {int} to {int} by {string}")]
fn search_for_path(world: &mut CoreWorld, start: usize, goal: usize, name: String) {
    let SearchResult { path, visited } = search(&world.algorithms, &name, (start, goal));
    let path = path.map_or("none".into(), |path| {
        format!("{} at {}", join(path.nodes), rounded_text(path.cost))
    });
    world
        .algorithms
        .keep([("path", path), ("visited", join(visited))]);
}

#[then(expr = "the found path should be {string} at a cost of {float}")]
fn found_path(world: &mut CoreWorld, path: String, cost: f64) {
    let expected = format!("{path} at {}", rounded_text(cost));
    assert_eq!(world.algorithms.result("path"), expected);
}

#[then("no path should be found")]
fn no_path(world: &mut CoreWorld) {
    assert_eq!(world.algorithms.result("path"), "none");
}

#[then(expr = "the search should have visited {string}")]
fn visited(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("visited"), expected);
}

#[then(expr = "searching for a path from {int} to {int} by {string} should fail with {string}")]
fn search_fails(world: &mut CoreWorld, start: usize, goal: usize, name: String, message: String) {
    let actual = panic_message(|| search(&world.algorithms, &name, (start, goal)));
    assert_eq!(actual, message);
}

#[then(expr = "the lowest costs from {int} should be {string}")]
fn costs(world: &mut CoreWorld, start: usize, expected: String) {
    let edges = &world.algorithms.edges;
    let costs = lowest_costs(&SearchGraph {
        node_count: edges.len(),
        start,
        edges: |node: usize| edges[node].clone(),
        is_goal: |_| false,
    });
    let texts = costs
        .into_iter()
        .map(|cost| cost.map_or("none".into(), rounded_text));
    assert_eq!(join(texts), expected);
}

#[given("the map")]
fn map(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    world.algorithms.map = table.rows.iter().map(|row| row[0].clone()).collect();
}

#[then(regex = r#"^the grid path from (\S+) to (\S+) should be "([^"]*)"$"#)]
fn grid_path_is(world: &mut CoreWorld, start: String, goal: String, expected: String) {
    let actual = found_grid_path(&world.algorithms.map, &start, &goal);
    assert_eq!(actual, expected);
}

#[then(regex = r#"^finding the grid path from (\S+) to (\S+) should fail with "([^"]*)"$"#)]
fn grid_path_fails(world: &mut CoreWorld, start: String, goal: String, message: String) {
    let actual = panic_message(|| found_grid_path(&world.algorithms.map, &start, &goal));
    assert_eq!(actual, message);
}

#[then(expr = "a priority queue of {string} should give {string}")]
fn priority_queue(_: &mut CoreWorld, items: String, expected: String) {
    let mut queue = PriorityQueue::new();
    for item in parse_list(&items) {
        let (name, priority) = item.split_once(':').expect("an item has a priority");
        let priority = priority.parse().expect("a priority is a number");
        queue.add(name.to_string(), priority);
    }
    let mut taken = Vec::new();
    while queue.size() > 0 {
        taken.extend(queue.take_first());
    }
    assert_eq!(taken.join(","), expected);
    assert_eq!(queue.take_first(), None);
}

#[then(expr = "a priority queue should refuse an item with {string}")]
fn priority_queue_refuses(_: &mut CoreWorld, message: String) {
    let actual = panic_message(|| PriorityQueue::new().add("item", f64::NAN));
    assert_eq!(actual, message);
}
