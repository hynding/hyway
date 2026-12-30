@typescript @rust
Feature: Checking wrappings against the libraries

    A wrapping says what a library export is called, what it takes and what it gives. The
    libraries are written by hand, so `hyway check` reads each export where it is declared
    and says where the two part ways.

    Rule: A wrapping that says what its exports say has no problems

        Scenario: A function in both languages
            Given the hyway wrapping:
                """
                # random unoccupied index (%)

                    Where _count_ is *count*
                    And _occupied_ is list of *count*
                    And _random_
                    Providing *count* or nothing

                    Wraps
                        In typescript, getRandomUnoccupiedIndex from hyway/core
                        In rust, random_unoccupied_index from hyway_core::arrays
                            taking _occupied_ as impl IntoIterator<Item = usize>
                            because it goes through the indices once
                """
            And the hyway wrapping of random
            And the typescript export "getRandomUnoccupiedIndex" is:
                """
                /** Picks one (or null): never an occupied one. */
                export const getRandomUnoccupiedIndex = (
                  count: number, // slots, with a comma
                  occupied: Iterable<number>,
                  random: () => number = Math.random,
                ): number | null => {
                """
            And the rust export "random_unoccupied_index" is:
                """
                /// Picks one.
                #[must_use]
                pub fn random_unoccupied_index(
                    count: usize,
                    occupied: impl IntoIterator<Item = usize>,
                    rng: &mut impl Rng,
                ) -> Option<usize> {
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario: A function with several types of its own, one of them unknown
            Given the hyway wrapping:
                """
                # followed keys (%)

                    Where _start_ is <node>
                    And _next node_ is rule of <node>, <step> giving <node>
                    And _key_ is rule of <node> giving <key>
                    Providing list of <step> or nothing

                    Wraps
                        In typescript, getFollowedKeys from hyway/core
                        In rust, followed_keys from hyway_core::graphs
                            called as followed_keys(&_start_, _next node_, _key_)
                            because it borrows the start
                """
            And the typescript export "getFollowedKeys" is:
                """
                export function getFollowedKeys<Node, Step>(
                  start: Node,
                  getNextNode: (node: Node, step: Step) => Node,
                  getKey: (node: Node) => unknown,
                ): Step[] | null {
                """
            And the rust export "followed_keys" is:
                """
                pub fn followed_keys<N, S, K>(
                    start: &N,
                    next_node: impl Fn(N, S) -> N,
                    key: impl Fn(N) -> K,
                ) -> Option<Vec<S>> {
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario: A function that takes rules, lists of any item and a shape taken apart
            Given the hyway wrapping:
                """
                # walked items (%)

                    Where _plan_ is *walk plan*
                    And _rows_ is list of list of <item>
                    And _match_ is rule of <item>, *count* giving yes or no
                    And _path_ is rule giving list of *count* or nothing
                    Providing list of <item> or nothing

                    Wraps
                        In typescript, getWalkedItems from hyway/core
                        In rust, walked_items from hyway_core::grids
                            called as walked_items(_plan_, &_rows_, _match_, _path_)
                            because it borrows the rows
                """
            And the hyway wrapping:
                """
                # walk plan (@)

                    step count: { type: count }

                    Wraps
                        In typescript, WalkPlan from hyway/core
                        In rust, WalkPlan from hyway_core::grids
                """
            And the typescript export "getWalkedItems" is:
                """
                type GetPath = () => number[] | null;

                export function getWalkedItems<T>(
                  { stepCount }: WalkPlan,
                  rows: readonly (readonly T[])[],
                  isMatch: (item: T, place: number) => boolean,
                  getPath: GetPath,
                ): T[] | null {
                """
            And the rust export "walked_items" is:
                """
                pub fn walked_items<'a, T: Copy>(
                    plan: WalkPlan,
                    rows: &'a [Vec<T>],
                    is_match: impl Fn(T, usize) -> bool,
                    mut path: impl FnMut() -> Option<Vec<usize>>,
                ) -> Option<Vec<T>>
                where
                    T: Clone,
                {
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario: A struct built with its constructor
            Given the hyway wrapping:
                """
                # seeded random (%)

                    Where _seed_ is *count*
                    Providing *random*

                    Wraps
                        In typescript, getSeededRandom from hyway/core
                        In rust, SeededRng from hyway_core::random
                            called as SeededRng::new(_seed_)
                            taking _seed_ as u64
                            because it is a struct that implements Rng
                """
            And the hyway wrapping of random
            And the typescript export "getSeededRandom" is:
                """
                export const getSeededRandom = (seed: number): (() => number) => {
                """
            And the rust export "SeededRng" is:
                """
                pub struct SeededRng(u64);

                impl SeededRng {
                    pub fn new(seed: u64) -> Self {
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario: A typescript input whose default says its type
            Given the hyway wrapping:
                """
                # random boolean (%)

                    Where _probability_ is *number*
                    Providing yes or no

                    Wraps
                        In typescript, getRandomBoolean from hyway/core
                """
            And the typescript export "getRandomBoolean" is:
                """
                export const getRandomBoolean = (probability = 0.5): boolean => {
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario Outline: A typescript function <case>
            Given the hyway wrapping:
                """
                # frequent index (%)

                    Where _items_ is list of *count*
                    Providing *count* or nothing

                    Wraps
                        In typescript, getFrequentIndex from hyway/core
                """
            And the typescript export "getFrequentIndex" is:
                """
                <declaration>
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

            Examples:
                | case                                       | declaration                                                                                                                                                                        |
                | that starts a variable of its own at null  | export const getFrequentIndex = (items: number[]): number \| null => { let best: number \| null = null; return best; };                                                             |
                | that can be called in more ways than one   | export function getFrequentIndex(items: number[]): number \| null; export function getFrequentIndex(items: number[], start: number): number; export function getFrequentIndex() {} |

        Scenario: An export with a name of its own for any type, called on what another export makes
            Given the hyway wrapping:
                """
                # grove label (%)

                    Where _tree_ is <item>
                    Providing <item>

                    Wraps
                        In typescript, getGroveLabel from hyway/core
                            called as getGroveLabel(getGrove(_tree_), _tree_)
                            also importing getGrove from hyway/core
                            because a grove is grown first
                """
            And the typescript export "getGroveLabel" is:
                """
                export const getGroveLabel = <Label>(tree: Label): Label => {
                """
            And the typescript export "getGrove" is:
                """
                export const getGrove = (tree: string): string => tree;
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

        Scenario: A shape and a choice
            Given the hyway wrapping:
                """
                # grid point (@)

                    x: { type: integer, rust: i32 }
                    row number: { type: integer, rust: i32 }

                    Wraps
                        In typescript, GridPoint from hyway/core
                        In typescript, equal by isSameGridPoint from hyway/core
                        In rust, GridPoint from hyway_core::grids
                """
            And the typescript export "GridPoint" is:
                """
                export interface GridPoint {
                  /** Column; grows right. */
                  readonly x: number;
                  rowNumber: number;
                }
                """
            And the typescript export "isSameGridPoint" is:
                """
                export const isSameGridPoint = (a: GridPoint, b: GridPoint): boolean => a.x === b.x;
                """
            And the rust export "GridPoint" is:
                """
                #[derive(Clone)]
                pub struct GridPoint {
                    /// Column.
                    pub x: i32,
                    pub row_number: i32,
                }
                """
            When I check the hyway wrapping
            Then the wrapping should have no problems

    Rule: Where a wrapping and its export part ways is said by name

        Scenario Outline: A typescript function <case>
            Given the hyway wrapping:
                """
                # ramped number (%)

                    Where _start_ is *integer*
                    And _limit_ is *integer*
                    Providing *integer*

                    Wraps
                        In typescript, getRampedNumber from hyway/core
                """
            And the typescript export "getRampedNumber" is:
                """
                <declaration>
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                <problem>
                """

            Examples:
                | case                       | declaration                                                                      | problem                                                                       |
                | with its inputs swapped    | export const getRampedNumber = (limit: number, start: number): number => {        | typescript: input 1 of getRampedNumber is limit, not start\ntypescript: input 2 of getRampedNumber is start, not limit |
                | with an input too many     | export const getRampedNumber = (start: number, limit: number, by = 1): number => { | typescript: getRampedNumber takes 3 inputs (start, limit, by), not 2         |
                | with an input of text      | export const getRampedNumber = (start: string, limit: number): number => {        | typescript: getRampedNumber takes start as string, not number                 |
                | that gives something else  | export const getRampedNumber = (start: number, limit: number): number[] => {      | typescript: getRampedNumber gives number[], not number                        |
                | that is no function        | export const getRampedNumber = 5;                                                 | typescript: getRampedNumber is not declared as a function                     |

        Scenario Outline: A rust function <case>
            Given the hyway wrapping:
                """
                # random item (%)

                    Where _items_ is list of <item>
                    And _count_ is *count*
                    Providing <item> or nothing

                    Wraps
                        In rust, random_item from hyway_core::arrays
                            called as <call>
                            because the slice is borrowed
                """
            And the rust export "random_item" is:
                """
                <declaration>
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                <problem>
                """

            Examples:
                | item   | case                                       | call                          | declaration                                                       | problem                                                              |
                | <item> | that borrows what it is handed whole       | random_item(_items_, _count_) | pub fn random_item<T>(items: &[T], count: usize) -> Option<T> {   | rust: random_item borrows items, so its call needs &_items_          |
                | <item> | that is lent what it takes whole           | random_item(&_items_, _count_) | pub fn random_item<T>(items: Vec<T>, count: usize) -> Option<T> { | rust: random_item takes items whole, so its call needs _items_       |
                | <item> | called by another name                     | pick(&_items_, _count_)       | pub fn random_item<T>(items: &[T], count: usize) -> Option<T> {   | rust: random_item is called as pick                                  |
                | <item> | called without one of its inputs           | random_item(&_items_)         | pub fn random_item<T>(items: &[T], count: usize) -> Option<T> {   | rust: random_item takes 2 inputs (items, count), not 1               |
                | <item> | that counts in a type of its own           | random_item(&_items_, _count_) | pub fn random_item<T>(items: &[T], count: i32) -> Option<T> {     | rust: random_item takes count as i32, not usize                      |
                | <item> | that gives a borrow the wrapping leaves out | random_item(&_items_, _count_) | pub fn random_item<T>(items: &[T], count: usize) -> Option<&T> {  | rust: random_item gives Option<&T>, not Option<T>                    |

        Scenario Outline: A type <case>
            Given the hyway wrapping:
                """
                # <title>

                    <fields>

                    Wraps
                        In <language>, Kind from <module>
                """
            And the <language> export "Kind" is:
                """
                <declaration>
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                <problem>
                """

            Examples:
                | case                             | title    | fields               | language   | module            | declaration                             | problem                                                  |
                | with a field of another type     | kind (@) | size: { type: count } | typescript | hyway/core        | export interface Kind { size: string; } | typescript: Kind holds size: string, not size: number    |
                | with a field the wrapping lacks  | kind (@) | size: { type: count } | rust       | hyway_core::kinds | pub struct Kind { pub size: usize, pub age: usize } | rust: Kind holds size: usize, age: usize, not size: usize |
                | with another word                | kind (\|) | big wolf: Large.    | typescript | hyway/core        | export type Kind = "smallWolf";         | typescript: Kind holds smallWolf, not bigWolf            |
                | with a word the wrapping lacks   | kind (\|) | big wolf: Large.    | rust       | hyway_core::kinds | pub enum Kind { BigWolf, SmallWolf }    | rust: Kind holds BigWolf, SmallWolf, not BigWolf         |
                | that is declared as something else | kind (@) | size: { type: count } | rust     | hyway_core::kinds | pub trait Kind {}                       | rust: Kind is not declared as a type with fields         |

        Scenario: An export that is not there
            Given the hyway wrapping:
                """
                # grid point (@)

                    x: integer

                    Wraps
                        In typescript, GridPoint from hyway/core
                        In typescript, equal by isSamePoint from hyway/core
                        In rust, GridPoint from hyway_core::grids
                """
            And the rust export "GridPoint" is:
                """
                pub struct GridPoint { pub x: i64 }
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                typescript: hyway/core has no GridPoint
                typescript: hyway/core has no isSamePoint
                """

        Scenario: What a call names beside the export is not there
            Given the hyway wrapping:
                """
                # grove size (%)

                    Where _tree_ is *count*
                    Providing *count*

                    Wraps
                        In rust, called as Grove::new(_tree_).size()
                            also importing Grove from hyway_core::groves
                            because the size is a method of the grove
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                rust: hyway_core::groves has no Grove
                """

        Scenario: A wrapping that wraps nothing
            Given the hyway wrapping:
                """
                # ramped number (%)

                    Where _start_ is *integer*
                    Providing *integer*
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                it wraps no export: no line says "In <language>, <export> from <module>"
                """

        Scenario: A line that names no export hyway can read
            Given the hyway wrapping:
                """
                # ramped number (%)

                    Where _start_ is *integer*
                    Providing *integer*

                    Wraps
                        In typescript, getRampedNumber from hyway/core
                        In rust ramped_number of hyway_core::ramp
                """
            And the typescript export "getRampedNumber" is:
                """
                export const getRampedNumber = (start: number): number => start;
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                hyway cannot read "In rust ramped_number of hyway_core::ramp"
                """

    Rule: The command checks every wrapping of the project

        Background:
            Given the project has each language's map
            And the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "languages/hyway/core/math/ramped-number.hyway" is
                """
                # ramped number (%)

                    Where _start_ is *integer*
                    Providing *integer*

                    Wraps
                        In typescript, getRampedNumber from hyway/core
                        In rust, ramped_number from hyway_core::math::ramp
                """
            And the project's file "languages/typescript/src/core/index.ts" is
                """
                export * from "./math/index.js";
                """
            And the project's file "languages/typescript/src/core/math/index.ts" is
                """
                export * from "./ramp/index.js";
                """
            And the project's file "languages/typescript/src/core/math/ramp/index.ts" is
                """
                export * from "./getRampedNumber.js";
                """
            And the project's file "languages/typescript/src/core/math/ramp/getRampedNumber.ts" is
                """
                export const getRampedNumber = (start: number): number => start;
                """
            And the project's file "languages/rust/core/src/math/ramp/mod.rs" is
                """
                mod ramped_number;
                pub use ramped_number::ramped_number;
                """

        Scenario: Every wrapping is as its exports are
            Given the project's file "languages/rust/core/src/math/ramp/ramped_number.rs" is
                """
                pub fn ramped_number(start: i64) -> i64 { start }
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway: 1 of 1 wrappings match their exports
                """
            And the hyway command should have passed

        Scenario: Another file of the same name that the layer does not export is passed over
            Given the project's file "languages/rust/core/src/math/ramp/ramped_number.rs" is
                """
                pub fn ramped_number(start: i64) -> i64 { start }
                """
            And the project's file "languages/typescript/src/core/drafts/index.ts" is
                """
                export * from "./getRampedNumber.js";
                """
            And the project's file "languages/typescript/src/core/drafts/getRampedNumber.ts" is
                """
                export const getRampedNumber = (first: string): number => 0;
                """
            When I run the hyway command "check"
            Then the hyway command should have passed

        Scenario: A wrapping that differs fails the command
            Given the project's file "languages/rust/core/src/math/ramp/ramped_number.rs" is
                """
                pub fn ramped_number(start: i32) -> i64 { start.into() }
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway/core/math/ramped-number.hyway: rust: ramped_number takes start as i32, not i64
                languages/hyway: 0 of 1 wrappings match their exports
                """
            And the hyway command should have failed

        Scenario Outline: An item its folder does not export is not there, in <language>
            Given the project's file "languages/rust/core/src/math/ramp/ramped_number.rs" is
                """
                pub fn ramped_number(start: i64) -> i64 { start }
                """
            And the project's file "<index>" is
                """
                // nothing yet
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway/core/math/ramped-number.hyway: <problem>
                languages/hyway: 0 of 1 wrappings match their exports
                """

            Examples:
                | language   | index                                           | problem                                             |
                | typescript | languages/typescript/src/core/math/ramp/index.ts | typescript: hyway/core has no getRampedNumber       |
                | rust       | languages/rust/core/src/math/ramp/mod.rs         | rust: hyway_core::math::ramp has no ramped_number   |

        Scenario: A module that is in no library
            Given the project's file "languages/hyway/core/math/ramped-number.hyway" is
                """
                # ramped number (%)

                    Where _start_ is *integer*
                    Providing *integer*

                    Wraps
                        In typescript, getRampedNumber from lodash
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway/core/math/ramped-number.hyway: typescript: lodash has no getRampedNumber
                languages/hyway: 0 of 1 wrappings match their exports
                """

    Rule: The command checks that every export has a wrapping or a reason to have none

        Background:
            Given the project has each language's map
            And the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "languages/hyway/core/math/mean.hyway" is
                """
                # mean (%)

                    Where _values_ is list of *number*
                    Providing *number*

                    Wraps
                        In typescript, called as getMean(_values_)
                            also importing getMean from hyway/core
                            because it is short
                """
            And the project's file "languages/typescript/src/core/index.ts" is
                """
                export * from "./math/index.js";
                """
            And the project's file "languages/typescript/src/core/math/index.ts" is
                """
                export * from "./getMean.js";
                export type * from "./Shape.js";
                """
            And the project's file "languages/typescript/src/core/math/getMean.ts" is
                """
                export const getMean = (values: number[]): number => 0;
                """
            And the project's file "languages/rust/core/src/lib.rs" is
                """
                pub mod data_formats;
                """
            And the project's file "languages/rust/core/src/data_formats/mod.rs" is
                """
                mod text_error;
                pub use text_error::TextError;
                pub(crate) use text_error::Inner;
                """

        Scenario: An export with neither fails the command
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway/unwrapped.yaml: core/math/Shape in typescript has no wrapping and no reason
                languages/hyway/unwrapped.yaml: core/data-formats/TextError in rust has no wrapping and no reason
                languages/hyway: 1 of 1 wrappings match their exports
                """
            And the hyway command should have failed

        Scenario: A reason for an export, or for the folder it is in, leaves it out
            Given the project's file "languages/hyway/unwrapped.yaml" is
                """
                core/math/Shape: It is a class.
                core/data-formats: Nothing in it can be said.
                """
            When I run the hyway command "check"
            Then the hyway command should have passed

        Scenario: An entry that gives no reason or leaves out nothing fails the command
            Given the project's file "languages/hyway/unwrapped.yaml" is
                """
                core/math/Shape:
                core/data-formats: Nothing in it can be said.
                core/math/getMean: It is wrapped after all.
                core/math/Sha: It is only the start of a name.
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway/unwrapped.yaml: core/math/Shape is left out with no reason
                languages/hyway/unwrapped.yaml: core/math/getMean leaves out nothing: it is wrapped, or no library exports it
                languages/hyway/unwrapped.yaml: core/math/Sha leaves out nothing: it is wrapped, or no library exports it
                languages/hyway: 1 of 1 wrappings match their exports
                """
            And the hyway command should have failed

        Scenario Outline: A file that <case> fails the command
            Given the project's file "languages/hyway/unwrapped.yaml" is
                """
                <text>
                """
            When I run the hyway command "check"
            Then the hyway command should have failed

            Examples:
                | case             | text               |
                | is a list        | - core/math/Shape  |
                | is empty         | # nothing yet      |
