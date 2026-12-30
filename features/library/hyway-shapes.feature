@typescript @rust
Feature: Shapes, constants, refusals and creations of a game's own in a hyway file

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Orchard

            ## max trees = 12

            The most trees an orchard has.

            ## slope = -1.5

            ## options (*)

                rows: { type: count, default: 3 }

            ## plan (@)

            Where the trees stand.

                width: count
                trees: list of grid point
                gate: grid point

            ## event (!)

                pick:
                    at: grid point

            ## orchard state ($)

                plan
                trees: list of grid point
                gate: grid point
                picked: count
            """

    Rule: A game's own shapes and constants are written with its types

        Background:
            Given the hyway topic:
                """
                # Orchard picking

                ## trees per row = 4

                Trees planted side by side.

                ## room (%)

                    Providing *count*
                    Then give max trees - trees per row * 2
                """

        Scenario Outline: <part> in <language>
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | part                     | language   | text                                     |
                | a constant               | typescript | export const MAX_TREES = 12;             |
                | a constant               | rust       | pub const MAX_TREES: usize = 12;         |
                | a constant's description | rust       | /// The most trees an orchard has.       |
                | a fraction               | rust       | pub const SLOPE: f64 = -1.5;             |
                | a topic's own constant   | typescript | const TREES_PER_ROW = 4;                 |
                | a topic's own constant   | rust       | const TREES_PER_ROW: usize = 4;          |
                | a shape                  | typescript | export interface Plan {                  |
                | a shape                  | rust       | pub struct Plan {                        |
                | what a shape derives     | rust       | #[derive(Clone, Debug, PartialEq, Eq)]   |
                | a constant's use         | typescript | return MAX_TREES - TREES_PER_ROW * 2;    |
                | a constant's use         | rust       | MAX_TREES - TREES_PER_ROW * 2            |

    Rule: A field that shares its type's name is said once at any depth

        Scenario Outline: An event carries <text> in <language>
            Given the hyway game:
                """
                # Orchard

                ## options (*)

                    rows: { type: count, default: 3 }

                ## plan (@)

                    width: count

                ## event (!)

                    replant:
                        plan
                        count

                ## orchard state ($)

                    plan
                """
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text          |
                | typescript | plan: Plan    |
                | typescript | count: number |
                | rust       | plan: Plan    |
                | rust       | count: usize  |

    Rule: A creation refuses what it cannot start with, and may start with another creation

        Background:
            Given the hyway topic:
                """
                # Orchard planting

                ## planted (~+)

                    Where _plan_
                    Then set trees to trees of plan
                    set gate to gate of plan
                    set picked to 0

                ## regrown (+)

                    Where _plan_
                    But refuses when width of plan < 1 or width of plan > max trees with "width must be 1 to {max trees}, not {width of plan}"
                    And unless trees of plan has gate of plan with "a tree must stand at the gate"
                    Then do planted with plan

                ## picked over (+)

                    Where _plan_
                    Then refuse with "there must be a tree" when trees of plan is empty
                    let _nearest_ be first of trees of plan
                    do planted with plan
                    set gate to nearest
                    add 1 to picked

                ## never (+)

                    Where _plan_
                    Then refuse with "not today"
                    do planted with plan

                ## tried plan (~%)

                    Where _plan_
                    Providing plan or nothing
                    Then give nothing when trees of plan is empty
                    give plan

                ## grown (+)

                    Where _plan_
                    Then let _tried_ be tried plan of plan
                    refuse with "nothing grows here" when tried is nothing
                    do planted with tried

                ## opened (+)

                    Where _plan_
                    Then set trees to no trees
                    set gate to gate of plan
                    set picked to 0
                    emit pick with at -> gate

                ## reopened (+)

                    Where _plan_
                    Then do opened with plan
                """

        Scenario Outline: a value that must be there in <language>
            When I write the hyway item "grown" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                                |
                | typescript | if (tried === null) throw new RangeError("nothing grows here");     |
                | typescript | return planted(tried);                                              |
                | rust       | pub fn grown(plan: &Plan) -> Self {                                 |
                | rust       | let tried = Self::tried_plan(plan);                                 |
                | rust       | let Some(tried) = tried else {                                      |
                | rust       | panic!("nothing grows here");                                       |

        Scenario Outline: a creation cannot start with one that reports events, in <language>
            Then writing the hyway item "reopened" in <language> should fail with 'hyway cannot start with "opened" yet: it reports events'

            Examples:
                | language   |
                | typescript |
                | rust       |

        Scenario: a state built from an input that is also read, in typescript
            When I write the hyway item "planted" in typescript
            Then the written text should be:
                """
                function planted(plan: Plan): OrchardState {
                  const orchard: OrchardState = { plan, trees: plan.trees, gate: plan.gate, picked: 0 };
                  return orchard;
                }
                """

        Scenario: a state built from an input that is also read, in rust
            When I write the hyway item "planted" in rust
            Then the written text should be:
                """
                    fn planted(plan: Plan) -> Self {
                        Self { trees: plan.trees.clone(), gate: plan.gate, picked: 0, plan }
                    }
                """

        Scenario: refusals before a state that another creation gives, in typescript
            When I write the hyway item "regrown" in typescript
            Then the written text should be:
                """
                export function regrown(plan: Plan): OrchardState {
                  if (plan.width < 1 || plan.width > MAX_TREES) {
                    throw new RangeError(`width must be 1 to ${MAX_TREES}, not ${plan.width}`);
                  }
                  if (!plan.trees.some((each) => isSameGridPoint(each, plan.gate))) {
                    throw new RangeError("a tree must stand at the gate");
                  }
                  return planted(plan);
                }
                """

        Scenario: refusals before a state that another creation gives, in rust
            When I write the hyway item "regrown" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When its input is refused, with the message that says why.
                    #[must_use]
                    pub fn regrown(plan: Plan) -> Self {
                        assert!((1..=MAX_TREES).contains(&plan.width), "width must be 1 to {MAX_TREES}, not {}", plan.width);
                        assert!(plan.trees.contains(&plan.gate), "a tree must stand at the gate");
                        Self::planted(plan)
                    }
                """

        Scenario: a state that another creation gives and that changes after, in typescript
            When I write the hyway item "picked over" in typescript
            Then the written text should be:
                """
                export function pickedOver(plan: Plan): OrchardState {
                  if (plan.trees.length === 0) throw new RangeError("there must be a tree");
                  const nearest = getRequiredItem(plan.trees, 0);
                  let orchard = planted(plan);
                  orchard = { ...orchard, gate: nearest, picked: orchard.picked + 1 };
                  return orchard;
                }
                """

        Scenario: a state that another creation gives and that changes after, in rust
            When I write the hyway item "picked over" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When its input is refused, with the message that says why.
                    #[must_use]
                    pub fn picked_over(plan: Plan) -> Self {
                        assert!(!plan.trees.is_empty(), "there must be a tree");
                        let nearest = plan.trees[0];
                        let mut state = Self::planted(plan);
                        state.gate = nearest;
                        state.picked += 1;
                        state
                    }
                """

        Scenario Outline: a refusal with no condition in <language>
            When I write the hyway item "never" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                               |
                | typescript | throw new RangeError("not today"); |
                | rust       | panic!("not today");               |

    Rule: Values made from others, items that need no state and blocks that run once per item

        Background:
            Given the hyway topic:
                """
                # Orchard tending

                ## widened (%)

                    Where _plan_
                    And _more_ is *count*
                    Providing plan
                    Then give plan with width -> width of plan + more

                ## twice widened (%)

                    Providing plan
                    Then give widened of plan, 2

                ## taken (~?)

                    Where _spots_ is list of *grid point*
                    And _spot_ is *grid point*
                    Then give spots has spot

                ## blocked (%)

                    Providing yes or no
                    Then give taken of trees, gate

                ## standing (~?)

                    Where _spot_ is *grid point*
                    Then give trees has spot

                ## corner (%)

                    Providing yes or no
                    Then give standing of a grid point with x -> 0, y -> 0

                ## pick all (#)

                    Then each _tree_ in trees
                        emit pick with at -> tree
                        add 1 to picked
                    each _row_ in 1 up to rows
                        add row to picked
                    set trees to trees of plan
                    set plan to widened of plan, 1

                ## way (~%)

                    Providing list of *direction* or nothing
                    Then give visiting directions of gate, trees
                        where path of _cell_, _direction_ is trees

                ## way length (%)

                    Providing *count* or nothing
                    Then give length of way

                ## first turn (%)

                    Providing *direction* or nothing
                    Then give first of way

                ## last turn (%)

                    Providing *direction* or nothing
                    Then give last of way

                ## replant (#)

                    Where _spots_ is list of *grid point*
                    Then set trees to spots

                ## turns (%)

                    Providing *count*
                    Then let _found way_ be way
                    when found way is not nothing and picked is 0
                        give length of found way
                    give picked

                ## way in (%)

                    Providing list of *grid point*
                    Then give gate followed by no grid points
                """

        Scenario Outline: <item> in <language>: <case>
            When I write the hyway item "<item>" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item          | case                                | language   | text                                                                      |
                | widened       | an item that reads no state         | typescript | export function getWidened(plan: Plan, more: number): Plan {              |
                | widened       | an item that reads no state         | rust       | pub fn widened(plan: &Plan, more: usize) -> Plan {                        |
                | widened       | a value with a field changed        | typescript | return { ...plan, width: plan.width + more };                             |
                | widened       | a value with a field changed        | rust       | Plan { width: plan.width + more, trees: plan.trees.clone(), gate: plan.gate } |
                | twice widened | a call to an item that needs none   | typescript | return getWidened(state.plan, 2);                                         |
                | twice widened | the state's own value lent          | rust       | Self::widened(&self.plan, 2)                                              |
                | taken         | a list taken as a slice             | rust       | fn is_taken(spots: &[GridPoint], spot: GridPoint) -> bool {               |
                | blocked       | the state's own list lent           | rust       | Self::is_taken(&self.trees, self.gate)                                    |
                | corner        | a call handed a new value           | typescript | return isStanding(state, { x: 0, y: 0 });                                 |
                | corner        | a call handed a new value           | rust       | self.is_standing(GridPoint { x: 0, y: 0 })                                |
                | pick all      | a block for each item               | typescript | for (const tree of orchard.trees) {                                       |
                | pick all      | a block for each item               | rust       | for &tree in &self.trees {                                                |
                | pick all      | a block for each whole number       | typescript | for (let row = 1; row < orchard.options.rows; row++) {                    |
                | pick all      | a list copied over another          | rust       | self.trees.clone_from(&self.plan.trees);                                  |
                | way length    | the length of what may be nothing   | typescript | return getWay(state)?.length ?? null;                                     |
                | way length    | the length of what may be nothing   | rust       | self.way().map(\|found\| found.len())                                     |
                | first turn    | the first of what may be nothing    | typescript | return getWay(state)?.[0] ?? null;                                        |
                | first turn    | the first of what may be nothing    | rust       | self.way().and_then(\|found\| found.first().copied())                     |
                | last turn     | the last of what may be nothing     | typescript | return getWay(state)?.at(-1) ?? null;                                     |
                | last turn     | the last of what may be nothing     | rust       | self.way().and_then(\|found\| found.last().copied())                      |
                | replant       | a borrowed list kept               | rust       | self.trees = spots.to_vec();                                              |
                | turns         | what a condition says is there      | typescript | return foundWay.length;                                                   |
                | way in        | a list of one item                  | typescript | return [state.gate];                                                      |

    Rule: Lists of lists are lent, places are paired with what stands there, and numbers meet in one type

        Background:
            Given the hyway topic:
                """
                # Orchard harvest

                ## can pick (?)

                    Then give picked < max trees

                ## has fruit (~?)

                    Then give picked > 0

                ## ripe (?)

                    Then give can pick and has fruit

                ## harvest (#)

                    Where _baskets_ is list of list of *grid point*
                    Then each _place_ in 0 up to length of baskets
                        let _basket_ be required item of baskets, place
                        add place to picked
                        set trees to basket

                ## empty baskets (#)

                    Where _baskets_ is list of list of *grid point*
                    Then each _place_ in 0 up to length of baskets
                        let _basket_ be required item of baskets, place
                        set trees to basket

                ## walk (#)

                    Then let _found_ be trees
                    each _place_ in 0 up to length of found
                        let _tree_ be required item of found, place
                        add place to picked
                        set gate to tree

                ## second tree (%)

                    Providing grid point
                    Then give required item of trees, 1

                ## wait (#)

                    Where _random_
                    And _turns_ is *count*
                    Then let _luck_ be random integer of 0, 3, random when random boolean of 0.5, random, otherwise turns
                    each _turn_ in 0 up to luck
                        add 1 to picked

                ## restarted (+)

                    Where _options_
                    And _plan_
                    Then set plan to plan with width -> rows
                    set trees to trees of plan
                    set gate to gate of plan
                    set picked to 0
                """

        Scenario Outline: <item> in <language>: <case>
            When I write the hyway item "<item>" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item          | case                                | language   | text                                                                      |
                | can pick      | a question that starts with can     | typescript | export function canPick(state: OrchardState): boolean {                   |
                | can pick      | a question that starts with can     | rust       | pub fn can_pick(&self) -> bool {                                          |
                | has fruit     | a question that starts with has     | typescript | function hasFruit(state: OrchardState): boolean {                         |
                | ripe          | both asked                          | rust       | self.can_pick() && self.has_fruit()                                       |
                | harvest       | a list of a list read at its place  | typescript | const basket = getRequiredItem(baskets, place);                           |
                | harvest       | places and lists in one loop        | rust       | for (place, basket) in baskets.iter().enumerate() {                       |
                | harvest       | a lent list kept                    | rust       | self.trees = basket.to_vec();                                             |
                | empty baskets | a place nothing else reads          | rust       | for basket in baskets {                                                   |
                | walk          | places and points in one loop       | rust       | for (place, &tree) in found.iter().enumerate() {                          |
                | second tree   | an export that refuses is still one | typescript | return getRequiredItem(state.trees, 1);                                   |
                | second tree   | what Rust's own syntax does         | rust       | self.trees[1]                                                             |
                | wait          | a choice between two number types   | rust       | } else { i64::try_from(turns).expect("the number fits in an i64") };      |
                | wait          | a number no sentence reads          | rust       | for _ in 0..luck {                                                        |
                | restarted     | a field set from an input's own     | typescript | plan: { ...plan, width: options.rows },                                   |
                | restarted     | a field set from an input's own     | rust       | plan: Plan { width: options.rows, trees: plan.trees.clone(), gate: plan.gate } |

    Rule: What is kept is copied, digits take the type they meet, and a name nothing reads is left out

        Background:
            Given the hyway game:
                """
                # Nursery

                ## options (*)

                    rows: { type: count, default: 3 }

                ## sort (|)

                    apple: Red.
                    pear: Green.

                ## sapling (@)

                    marks: list of number
                    sort

                ## nursery state ($)

                    options
                    saplings: list of sapling
                    best: sapling
                """
            And the hyway topic:
                """
                # Nursery growing

                ## start (~+)

                    Where _options_
                    And _best_
                    Then set saplings to no saplings

                ## from saplings (+)

                    Where _saplings_ is list of *sapling*
                    And _options_
                    Then let _best_ be grown of first of saplings
                    do start with options, best
                    set saplings to saplings

                ## drawn marks (%)

                    Where _low_ is *number*
                    And _random_
                    Providing list of *number*
                    Then give each _place_ in 0 up to 3 as random number of low, 1, random

                ## raised (%)

                    Where _mark_ is *number*
                    Providing *number*
                    Then give larger of mark + 1 and 0

                ## grown (%)

                    Where _sapling_
                    Providing *sapling*
                    Then let _marks_ be each _mark_ in marks of sapling as raised of mark
                    give sapling with marks

                ## bare rows (%)

                    Providing list of yes or no
                    Then give each _sapling_ in saplings as yes

                ## all marks (%)

                    Providing list of list of *number*
                    Then give each _sapling_ in saplings as marks of sapling

                ## seen marks (%)

                    Providing list of list of *number*
                    Then give marks of best followed by all marks

                ## picked count (%)

                    Where _random_
                    Providing *count*
                    Then give length of random subset of saplings, 2, random

                ## first pear (%)

                    Where _marks_ is list of *number*
                    Providing *sapling*
                    Then let _pear_ be a sapling with marks, sort -> pear
                    give pear

                ## oddness (%)

                    Where _marks_ is list of *number*
                    And _random_
                    Providing *number*
                    Then give anomaly score of marks, all marks, 50, random
                """

        Scenario Outline: <item> in <language>: <case>
            When I write the hyway item "<item>" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item          | case                                  | language   | text                                                                      |
                | from saplings | a field an input of its name hides    | typescript | nursery = { ...nursery, saplings };                                       |
                | from saplings | a field an input of its name hides    | rust       | state.saplings = saplings.to_vec();                                       |
                | from saplings | an item that reads no state, asked    | rust       | let best = Self::grown(&saplings[0]);                                     |
                | drawn marks   | a place nothing reads                 | typescript | getCountedItems(3, () => getRandomNumber(low, 1, random))                 |
                | drawn marks   | a place nothing reads                 | rust       | (0..3).map(\|_\| random_number(low, 1.0, random)).collect()               |
                | bare rows     | an item nothing reads                 | typescript | state.saplings.map(() => true)                                            |
                | bare rows     | an item nothing reads                 | rust       | self.saplings.iter().map(\|_\| true).collect()                            |
                | raised        | digits beside a number                | typescript | return Math.max(mark + 1, 0);                                             |
                | raised        | digits beside a number                | rust       | (mark + 1.0).max(0.0)                                                     |
                | grown         | only the fields left are copied       | rust       | Sapling { marks, sort: sapling.sort }                                     |
                | all marks     | lists that stay where they are        | rust       | self.saplings.iter().map(\|sapling\| sapling.marks.clone()).collect()     |
                | seen marks    | a list that stays, put first          | rust       | std::iter::once(self.best.marks.clone()).chain(self.all_marks()).collect() |
                | picked count  | the length of what a call gives       | typescript | getRandomSubset(state.saplings, 2, random).length                         |
                | picked count  | the length of what a call gives       | rust       | random_subset(&self.saplings, 2, random).len()                            |
                | first pear    | a word in a value of its own          | typescript | const pear: Sapling = { marks, sort: "pear" };                            |
                | oddness       | an export called in words of its own  | typescript | getAnomalyScore(getIsolationForest(getAllMarks(state), { treeCount: 50 }, random), marks) |
                | oddness       | an export that is a method            | rust       | ..IsolationForestOptions::default() }, random).anomaly_score(marks)       |

    Rule: Lists join lists, whole numbers are searched, and an item is lent from wherever it stays

        Background:
            Given the hyway topic:
                """
                # Orchard hedges

                ## hedge (@)

                    rows: list of list of grid point
                    longest: count

                ## from hedge (+)

                    Where _hedge_
                    And _trees_ is list of *grid point*
                    Then set plan to grown plan of trees
                    set gate to first of trees
                    set picked to longest row of hedge

                ## grown plan (%)

                    Where _trees_ is list of *grid point*
                    Providing *plan*
                    Then give a plan with width -> 1, trees, gate -> first of trees

                ## all rows (%)

                    Where _hedge_
                    Providing list of list of *grid point*
                    Then let _spare_ be each _place_ in 0 up to 2 as no grid points
                    give rows of hedge followed by spare

                ## both (%)

                    Where _others_ is list of *grid point*
                    Providing list of *grid point*
                    Then give trees followed by each _tree_ in others as gate of plan

                ## all plants (%)

                    Where _hedge_
                    Providing list of *grid point*
                    Then give trees followed by flattened list of rows of hedge

                ## longest row (%)

                    Where _hedge_
                    Providing *count*
                    Then let _row_ be required item of rows of hedge, 0
                    give length of row

                ## bare before (?)

                    Where _hedge_
                    And _place_ is *count*
                    Then give any _earlier_ in 0 up to place where required item of rows of hedge, earlier is empty

                ## no berries (%)

                    Providing list of *berry*
                    Then give no berries

                ## berry (@)

                    size: count
                """

        Scenario Outline: <item> in <language>: <case>
            When I write the hyway item "<item>" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item        | case                                  | language   | text                                                                      |
                | all rows    | a list joined to another              | typescript | return [...hedge.rows, ...spare];                                         |
                | all rows    | lists of lists joined                 | rust       | hedge.rows.iter().cloned().chain(spare).collect()                         |
                | both        | a list joined to one made from others | typescript | return [...state.trees, ...others.map(() => state.plan.gate)];            |
                | both        | a list joined to one made from others | rust       | self.trees.iter().copied().chain(others.iter().copied().map(\|_\| self.plan.gate)).collect() |
                | all plants  | a list joined to what a call gives    | typescript | return [...state.trees, ...hedge.rows.flat()];                            |
                | all plants  | a list joined to what a call gives    | rust       | self.trees.iter().copied().chain(hedge.rows.concat()).collect() |
                | longest row | an item of a field's list             | rust       | let row = &hedge.rows[0];                                                 |
                | bare before | whole numbers searched                | typescript | if (getRequiredItem(hedge.rows, earlier).length === 0) return true;       |
                | bare before | whole numbers searched                | rust       | (0..place).any(\|earlier\| hedge.rows[earlier].is_empty())                |
                | from hedge  | an input kept for a field and read    | rust       | plan: Self::grown_plan(&trees),                                           |
                | no berries  | none of a plural in ies               | typescript | return [];                                                                |

    Rule: What a call names beside its export is brought in

        Background:
            Given the hyway topic:
                """
                # Orchard oddness

                ## oddness (%)

                    Where _marks_ is list of *number*
                    And _samples_ is list of list of *number*
                    And _random_
                    Providing *number*
                    Then give anomaly score of marks, samples, 50, random
                """

        Scenario Outline: What a call names beside its export is imported in <language>
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                                                                  |
                | typescript | import { getAnomalyScore, getIsolationForest } from "hyway/core";                                     |
                | rust       | use hyway_core::machine_learning::isolation_forests::{IsolationForest, IsolationForestOptions};       |
