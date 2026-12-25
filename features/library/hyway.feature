@typescript
Feature: The hyway language

    Rule: A topic file writes the feature file its game already has

        Scenario Outline: <game> <topic> writes its feature
            Given the hyway game "games/<game>/hyway/game.hyway" with its topic "games/<game>/hyway/<topic>.hyway"
            When I write the feature of the hyway topic for "typescript,rust"
            Then the written text should be the file "features/games/<game>/<topic>.feature"

            Examples:
                | game      | topic      |
                | snake     | steering   |
                | snake     | movement   |
                | snake     | eating     |
                | snake     | collisions |
                | ice-slide | new-game   |
                | ice-slide | sliding    |
                | ice-slide | collecting |
                | ice-slide | solving    |

    Rule: A game's hyway files write the whole file its game already has

        Scenario Outline: <game>'s whole <language> file is written from its hyway files, whatever its layout
            Given the hyway game "games/<game>/hyway/game.hyway" with every topic under "games/<game>/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the hyway file in <language>
            Then the file "games/<game>/<file>" should be the written text, whatever its layout

            Examples:
                | game      | language   | file                    |
                | snake     | typescript | typescript/src/index.ts |
                | snake     | rust       | rust/src/lib.rs         |
                | ice-slide | typescript | typescript/src/index.ts |
                | ice-slide | rust       | rust/src/lib.rs         |

    Rule: An item is written as the code its game already has

        Scenario Outline: set direction is written as snake's own <language>
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/steering.hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the hyway item "set direction" in <language>
            Then the file "<file>" should hold the written text, whatever its layout

            Examples:
                | language   | file                                |
                | typescript | games/snake/typescript/src/index.ts |
                | rust       | games/snake/rust/src/lib.rs         |

        Scenario Outline: <item> is written as snake's own <language>, which its formatter lays out
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/movement.hyway"
            And the game's other topics under "games/snake/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the hyway item "<item>" in <language>
            Then the file "<file>" should hold the written text, whatever its layout

            Examples:
                | item                  | language   | file                                |
                | start                 | typescript | games/snake/typescript/src/index.ts |
                | start                 | rust       | games/snake/rust/src/lib.rs         |
                | toggle pause          | typescript | games/snake/typescript/src/index.ts |
                | toggle pause          | rust       | games/snake/rust/src/lib.rs         |
                | take queued direction | typescript | games/snake/typescript/src/index.ts |
                | take queued direction | rust       | games/snake/rust/src/lib.rs         |
                | next head             | typescript | games/snake/typescript/src/index.ts |
                | next head             | rust       | games/snake/rust/src/lib.rs         |
                | tick                  | typescript | games/snake/typescript/src/index.ts |
                | tick                  | rust       | games/snake/rust/src/lib.rs         |
                | new game              | typescript | games/snake/typescript/src/index.ts |
                | new game              | rust       | games/snake/rust/src/lib.rs         |
                | tick interval ms      | typescript | games/snake/typescript/src/index.ts |
                | tick interval ms      | rust       | games/snake/rust/src/lib.rs         |
                | empty cells           | typescript | games/snake/typescript/src/index.ts |
                | empty cells           | rust       | games/snake/rust/src/lib.rs         |
                | place food            | typescript | games/snake/typescript/src/index.ts |
                | place food            | rust       | games/snake/rust/src/lib.rs         |
                | eat                   | typescript | games/snake/typescript/src/index.ts |
                | eat                   | rust       | games/snake/rust/src/lib.rs         |
                | die                   | typescript | games/snake/typescript/src/index.ts |
                | die                   | rust       | games/snake/rust/src/lib.rs         |

    Rule: Each sentence is written in each language's own way

        Background:
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    limit: { type: count, default: 3 }

                ## mode (|)

                    off: Dark.
                    on:
                        about: Lit.
                        rust: Lit

                ## lamp event (!)

                    switch:
                        to: mode
                        count: count
                    burn out: {}

                ## lamp state ($)

                    mode
                    presses: list of count
                    queue:
                        type: list of count
                        rust: VecDeque<usize>
                    locked: yes or no
                    total: count
                    last: count or nothing

                ## Layout

                    typescript:
                        names:
                            mode: LampMode
                            result: LampResult
                """
            And the hyway wrapping:
                """
                # within limit (?)

                    Where _value_ is *count*
                    And _limit_ is *count*

                    Wraps
                        In typescript, isWithinLimit from hyway/core
                        In rust, is_within_limit from hyway_core::math
                """
            And the hyway topic:
                """
                # Lamp switching

                ## press (~#)

                Press the switch.

                    Where _count_
                    And _wanted_ is *mode*
                    Providing yes or no
                    Then give no when locked
                    give no unless mode is off
                    give no when mode is on or locked
                    give no unless mode is wanted or mode is on
                    give no unless within limit of count, limit
                    add count to presses
                    set mode to on
                    set locked to yes
                    give yes

                ## reset (#)

                    Then set mode to off

                ## tally (~#)

                    Where _count_
                    Then add count to total
                    set last to count

                ## forget (~#)

                    Then set last to nothing

                ## order (#)

                    Where _count_
                    Providing yes or no
                    Then set locked to yes
                    give no unless mode is off
                    add count to total
                    set last to total
                    set locked to no
                    give yes

                ## flip (#)

                Turns the lamp over, or locks it when it is neither on nor off.

                    Then stop when locked
                    when mode is off
                        set mode to on
                    otherwise when mode is on
                        set mode to off
                    otherwise
                        set locked to yes
                    set locked to no unless total is limit
                    add limit to total when presses is empty
                    add total to presses unless within limit of total, limit

                ## brightest (~%)

                    Providing *count* or nothing
                    Then give nothing when presses is empty
                    let _recent_ be last of presses
                    let _oldest_ be first of presses
                    give oldest when presses has limit
                    give recent

                ## worn out (?)

                    Then give yes when last is nothing
                    give total is limit

                ## rewind (#)

                    Then set presses to queue
                    set last to brightest
                    set locked to no

                ## burn (~#)

                    Then emit burn out

                ## change (#)

                    Where _count_
                    Then let _bright_ be brightest
                    when bright is nothing
                        emit burn out
                        stop
                    let _dim_ be bright is total or worn out
                    let _shown_ be bright when dim, otherwise count
                    let _kept_ be nothing when locked, otherwise bright
                    set last to kept
                    set presses to count followed by presses
                    set presses to presses without its last
                    set queue to queue without its first
                    set queue to presses without its first
                    do flip
                    do tally with shown unless bright is last
                    emit switch with to -> mode, count
                    stop unless last is bright
                    do burn
                """

        Scenario Outline: <item> in typescript: <case>
            When I write the hyway item "<item>" in typescript
            Then the written text should be:
                """
                function <item>(<inputs>): LampState {
                  return { ...state, <changes> };
                }
                """

            Examples:
                | item   | case                                      | inputs                          | changes                                  |
                | tally  | a number is raised, a value is put as is  | state: LampState, count: number | total: state.total + count, last: count  |
                | forget | nothing is null                           | state: LampState                | last: null                               |

        Scenario: rust raises a number in place and wraps a value that may be nothing
            When I write the hyway item "tally" in rust
            Then the written text should be:
                """
                    fn tally(&mut self, count: usize) {
                        self.total += count;
                        self.last = Some(count);
                    }
                """

        Scenario: rust writes nothing as None
            When I write the hyway item "forget" in rust
            Then the written text should be:
                """
                    fn forget(&mut self) {
                        self.last = None;
                    }
                """

        Scenario: typescript keeps the state in a variable when a change is not the last thing
            When I write the hyway item "order" in typescript
            Then the written text should be:
                """
                export function order(state: LampState, count: number): LampState {
                  let lamp = state;
                  lamp = { ...lamp, locked: true };
                  if (lamp.mode !== "off") return lamp;
                  lamp = { ...lamp, total: lamp.total + count };
                  lamp = { ...lamp, last: lamp.total, locked: false };
                  return lamp;
                }
                """

        Scenario: a value worked out by an item of the game reads the changes before it, in typescript
            When I write the hyway item "rewind" in typescript
            Then the written text should be:
                """
                export function rewind(state: LampState): LampState {
                  let lamp = state;
                  lamp = { ...lamp, presses: lamp.queue };
                  lamp = { ...lamp, last: getBrightest(lamp), locked: false };
                  return lamp;
                }
                """

        Scenario: rust makes the same changes in the same order
            When I write the hyway item "order" in rust
            Then the written text should be:
                """
                    pub fn order(&mut self, count: usize) -> bool {
                        self.locked = true;
                        if self.mode != Mode::Off {
                            return false;
                        }
                        self.total += count;
                        self.last = Some(self.total);
                        self.locked = false;
                        true
                    }
                """

        Scenario: blocks, guarded changes and stop in typescript
            When I write the hyway item "flip" in typescript
            Then the written text should be:
                """
                /** Turns the lamp over, or locks it when it is neither on nor off. */
                export function flip(state: LampState): LampState {
                  let lamp = state;
                  if (lamp.locked) return lamp;
                  if (lamp.mode === "off") {
                    lamp = { ...lamp, mode: "on" };
                  } else if (lamp.mode === "on") {
                    lamp = { ...lamp, mode: "off" };
                  } else {
                    lamp = { ...lamp, locked: true };
                  }
                  if (lamp.total !== lamp.options.limit) lamp = { ...lamp, locked: false };
                  if (lamp.presses.length === 0) lamp = { ...lamp, total: lamp.total + lamp.options.limit };
                  if (!isWithinLimit(lamp.total, lamp.options.limit)) {
                    lamp = { ...lamp, presses: [...lamp.presses, lamp.total] };
                  }
                  return lamp;
                }
                """

        Scenario: blocks, guarded changes and stop in rust
            When I write the hyway item "flip" in rust
            Then the written text should be:
                """
                    /// Turns the lamp over, or locks it when it is neither on nor off.
                    pub fn flip(&mut self) {
                        if self.locked {
                            return;
                        }
                        if self.mode == Mode::Off {
                            self.mode = Mode::Lit;
                        } else if self.mode == Mode::Lit {
                            self.mode = Mode::Off;
                        } else {
                            self.locked = true;
                        }
                        if self.total != self.options.limit {
                            self.locked = false;
                        }
                        if self.presses.is_empty() {
                            self.total += self.options.limit;
                        }
                        if !is_within_limit(self.total, self.options.limit) {
                            self.presses.push(self.total);
                        }
                    }
                """

        Scenario: a function reads the state and gives a value, in typescript
            When I write the hyway item "brightest" in typescript
            Then the written text should be:
                """
                function getBrightest(state: LampState): number | null {
                  if (state.presses.length === 0) return null;
                  const recent = getRequiredItem(state.presses, state.presses.length - 1);
                  const oldest = getRequiredItem(state.presses, 0);
                  if (state.presses.includes(state.options.limit)) return oldest;
                  return recent;
                }
                """

        Scenario: a function borrows the state and wraps what may be nothing, in rust
            When I write the hyway item "brightest" in rust
            Then the written text should be:
                """
                    fn brightest(&self) -> Option<usize> {
                        if self.presses.is_empty() {
                            return None;
                        }
                        let recent = self.presses[self.presses.len() - 1];
                        let oldest = self.presses[0];
                        if self.presses.contains(&self.options.limit) {
                            return Some(oldest);
                        }
                        Some(recent)
                    }
                """

        Scenario: a predicate is a question in typescript
            When I write the hyway item "worn out" in typescript
            Then the written text should be:
                """
                export function isWornOut(state: LampState): boolean {
                  if (state.last === null) return true;
                  return state.total === state.options.limit;
                }
                """

        Scenario: a predicate is a question in rust
            When I write the hyway item "worn out" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn is_worn_out(&self) -> bool {
                        if self.last.is_none() {
                            return true;
                        }
                        self.total == self.options.limit
                    }
                """

        Scenario: a transition that only reports leaves the state as it was, in typescript
            When I write the hyway item "burn" in typescript
            Then the written text should be:
                """
                function burn(state: LampState): LampResult {
                  const events: LampEvent[] = [];
                  events.push({ type: "burnOut" });
                  return { state, events };
                }
                """

        Scenario: a transition that only reports returns its events, in rust
            When I write the hyway item "burn" in rust
            Then the written text should be:
                """
                    fn burn(&mut self) -> Vec<LampEvent> {
                        let mut events = Vec::new();
                        events.push(LampEvent::BurnOut);
                        events
                    }
                """

        Scenario: names, choices of two values, list changes, other transitions and events in typescript
            When I write the hyway item "change" in typescript
            Then the written text should be:
                """
                export function change(state: LampState, count: number): LampResult {
                  const events: LampEvent[] = [];
                  let lamp = state;
                  const bright = getBrightest(lamp);
                  if (bright === null) {
                    events.push({ type: "burnOut" });
                    return { state: lamp, events };
                  }
                  const isDim = bright === lamp.total || isWornOut(lamp);
                  const shown = isDim ? bright : count;
                  const kept = lamp.locked ? null : bright;
                  lamp = { ...lamp, last: kept, presses: [count, ...lamp.presses] };
                  lamp = { ...lamp, presses: lamp.presses.slice(0, -1), queue: lamp.queue.slice(1) };
                  lamp = { ...lamp, queue: lamp.presses.slice(1) };
                  lamp = flip(lamp);
                  if (!(lamp.last !== null && bright === lamp.last)) lamp = tally(lamp, shown);
                  events.push({ type: "switch", to: lamp.mode, count });
                  if (!(lamp.last !== null && lamp.last === bright)) return { state: lamp, events };
                  const burnResult = burn(lamp);
                  lamp = burnResult.state;
                  events.push(...burnResult.events);
                  return { state: lamp, events };
                }
                """

        Scenario: names, choices of two values, list changes, other transitions and events in rust
            When I write the hyway item "change" in rust
            Then the written text should be:
                """
                    pub fn change(&mut self, count: usize) -> Vec<LampEvent> {
                        let mut events = Vec::new();
                        let bright = self.brightest();
                        let Some(bright) = bright else {
                            events.push(LampEvent::BurnOut);
                            return events;
                        };
                        let is_dim = bright == self.total || self.is_worn_out();
                        let shown = if is_dim { bright } else { count };
                        let kept = if self.locked { None } else { Some(bright) };
                        self.last = kept;
                        self.presses = std::iter::once(count).chain(self.presses.clone()).collect();
                        self.presses.pop();
                        self.queue.pop_front();
                        self.queue = self.presses.iter().skip(1).copied().collect();
                        self.flip();
                        if self.last != Some(bright) {
                            self.tally(shown);
                        }
                        events.push(LampEvent::Switch { to: self.mode, count });
                        if self.last != Some(bright) {
                            return events;
                        }
                        events.extend(self.burn());
                        events
                    }
                """

        Scenario: a type's own equality is used where typescript compares or searches
            Given the hyway wrapping:
                """
                # count (@)

                    Wraps
                        In typescript, Count from hyway/core
                        In typescript, equal by isSameCount from hyway/core
                        In rust, Count from hyway_core::math
                """
            And the hyway topic:
                """
                # Lamp switching

                ## known (?)

                    Where _count_
                    Then give no unless count is total
                    give no when last is count
                    give no unless last is count
                    give presses has count
                """
            When I write the hyway item "known" in typescript
            Then the written text should be:
                """
                export function isKnown(state: LampState, count: number): boolean {
                  if (!isSameCount(count, state.total)) return false;
                  if (state.last !== null && isSameCount(state.last, count)) return false;
                  if (!(state.last !== null && isSameCount(state.last, count))) return false;
                  return state.presses.some((each) => isSameCount(each, count));
                }
                """

        Scenario: typescript returns the next state, and the same state when it leaves early
            When I write the hyway item "press" in typescript
            Then the written text should be:
                """
                /** Press the switch. */
                function press(state: LampState, count: number, wanted: LampMode): LampState {
                  if (state.locked) return state;
                  if (state.mode !== "off") return state;
                  if (state.mode === "on" || state.locked) return state;
                  if (state.mode !== wanted && state.mode !== "on") return state;
                  if (!isWithinLimit(count, state.options.limit)) return state;
                  return { ...state, presses: [...state.presses, count], mode: "on", locked: true };
                }
                """

        Scenario: rust changes the state in place and returns what the item provides
            When I write the hyway item "press" in rust
            Then the written text should be:
                """
                    /// Press the switch.
                    fn press(&mut self, count: usize, wanted: Mode) -> bool {
                        if self.locked {
                            return false;
                        }
                        if self.mode != Mode::Off {
                            return false;
                        }
                        if self.mode == Mode::Lit || self.locked {
                            return false;
                        }
                        if self.mode != wanted && self.mode != Mode::Lit {
                            return false;
                        }
                        if !is_within_limit(count, self.options.limit) {
                            return false;
                        }
                        self.presses.push(count);
                        self.mode = Mode::Lit;
                        self.locked = true;
                        true
                    }
                """

        Scenario: a public transition with no description and nothing to provide, in typescript
            When I write the hyway item "reset" in typescript
            Then the written text should be:
                """
                export function reset(state: LampState): LampState {
                  return { ...state, mode: "off" };
                }
                """

        Scenario: a public transition with no description and nothing to provide, in rust
            When I write the hyway item "reset" in rust
            Then the written text should be:
                """
                    pub fn reset(&mut self) {
                        self.mode = Mode::Off;
                    }
                """

        Scenario: changes that do not depend on one another are one next state, whose long line the formatter lays out
            Given the hyway topic:
                """
                # Lamp switching

                ## note (#)

                    Where _count_
                    Then set locked to mode is off or presses has count
                    set queue to presses without its last
                    set presses to count followed by presses
                    set total to count when mode is on, otherwise limit
                """
            When I write the hyway item "note" in typescript
            Then the written text should be:
                """
                export function note(state: LampState, count: number): LampState {
                  return { ...state, locked: state.mode === "off" || state.presses.includes(count), queue: state.presses.slice(0, -1), presses: [count, ...state.presses], total: state.mode === "on" ? count : state.options.limit };
                }
                """

        Scenario Outline: typescript steps through <case>
            Given the hyway topic:
                """
                # Lamp switching

                ## press (#)

                    Where _count_
                    Then <first>
                    <second>
                """
            When I write the hyway item "press" in typescript
            Then the written text should be:
                """
                export function press(state: LampState, count: number): LampState {
                  let lamp = state;
                  lamp = { ...lamp, <first change> };
                  lamp = { ...lamp, <second change> };
                  return lamp;
                }
                """

            Examples:
                | case                               | first              | second            | first change              | second change    |
                | a field changed twice              | set locked to yes  | set locked to no  | locked: true              | locked: false    |
                | a change that reads an earlier one | add count to total | set last to total | total: lamp.total + count | last: lamp.total |

        Scenario Outline: rust cannot write <case> yet
            Given the hyway topic:
                """
                # Lamp switching

                ## report (#)

                    Providing yes or no
                    Then <first>
                    <second>
                """
            Then writing the hyway item "report" in rust should fail with '<message>'

            Examples:
                | case                                          | first                                         | second   | message                                                          |
                | a transition that gives and reports events    | emit burn out                                 | give yes | hyway cannot write "report" yet: it gives and reports events     |
                | dropping the first of a list that is no deque | set presses to presses without its first      | give yes | hyway cannot pop the first of "presses" yet: it is not a deque   |

    Rule: Numbers, lists made from lists, new values, a new state and code written by hand

        Background:
            Given the hyway game:
                """
                # Plot

                ## options (*)

                    width: { type: count, default: 4, rust: i32 }
                    rows: { type: count, default: 2, rust: i32 }
                    shift: { type: integer, default: 1 }

                ## cell (@)

                    x: integer
                    y: integer

                ## plot event (!)

                    sow:
                        at: cell

                ## plot state ($)

                    options
                    beds: list of cell
                    queue:
                        type: list of cell
                        rust: VecDeque<Cell>
                    picked: cell or nothing
                    count

                ## Layout

                    typescript:
                        names:
                            result: PlotResult
                    rust:
                        names:
                            new plot: new
                """
            And the hyway wrapping:
                """
                # spare item (%)

                    Where _items_ is list of <item>
                    Providing <item> or nothing

                    Wraps
                        In typescript, getSpareItem from hyway/core
                        In rust, spare_item from hyway_core::plots
                            called as spare_item(&_items_)
                            providing Option<&<item>>
                            because it lends the item
                """
            And the hyway wrapping:
                """
                # free slots (%)

                    Where _count_ is *count*
                    And _taken_ is list of *count*
                    Providing list of *count*

                    Wraps
                        In typescript, getFreeSlots from hyway/core
                        In rust, free_slots from hyway_core::plots
                            taking _count_ as u32
                            because a plot never has more slots
                """
            And the hyway topic:
                """
                # Plot sowing

                ## new plot (+)

                Starts a plot.

                    Where _options_
                    Then let _half_ be width divided down by 2
                    set beds to each _column_ in 0 up to half as a cell with x -> column, y -> rows - 1
                    set queue to no cells
                    set picked to nothing
                    set count to larger of width and 3
                    emit sow with at -> first of beds
                    let _spot_ be spare item of beds
                    stop when spot is nothing
                    set picked to spot

                Prose after an item's first block is not part of its description.

                ## bare plot (+)

                    Where _options_
                    Then set beds to no cells
                    set count to 0

                ## replant (#)

                    Where _picked_ is *cell*
                    Then add picked to beds

                ## start over (#)

                    Then do bare plot with options

                ## chosen plot (+)

                    Where _chosen_ is *options*
                    Then set options to chosen
                    set beds to no cells
                    set queue to no cells
                    set picked to nothing
                    set count to 0

                ## area (%)

                    Providing *count*
                    Then give width * rows + count modulo 3 - 1

                ## reach (%)

                    Providing *integer*
                    Then give smaller of -shift and x of first of beds

                ## columns (%)

                    Providing list of *integer*
                    Then give each _bed_ in beds as x of bed / 2

                ## spread (%)

                    Providing list of *cell*
                    Then let _row_ be 1
                    give each _column_ in 0 up to width as a cell with x -> column, y -> row

                ## late (%)

                    Providing list of *count*
                    Then give each _column_ in 1 up to width as column

                ## run (%)

                    Providing list of *count*
                    Then give 0 up to width

                ## halved (%)

                    Providing *integer*
                    Then give shift divided down by 2

                ## pace (%)

                    Providing *integer*
                        In rust, written as u32
                    Then give shift - rows

                ## share (%)

                    Providing *number*
                    Then give width

                ## open (%)

                    Providing list of *count*
                    Then let _taken_ be each _bed_ in beds as x of bed
                    give free slots of width, taken

                ## shut (%)

                    Providing list of *count*
                    Then give free slots of count, each _bed_ in beds as y of bed

                ## grow (#)

                    Then add rows to count

                ## by hand (%)

                Counts the beds.

                    Providing *count*
                    Then give count

                    **typescript**
                    export function byHand(state: PlotState): number {
                      return state.beds.length;
                    }

                    **rust**
                    #[must_use]
                    pub fn by_hand(&self) -> usize {
                        let beds = &self.beds;

                        beds.len()
                    }
                """

        Scenario: a creation starts a new state, in typescript
            When I write the hyway item "new plot" in typescript
            Then the written text should be:
                """
                /** Starts a plot. */
                export function newPlot(options: Options): PlotResult {
                  const events: PlotEvent[] = [];
                  const half = Math.floor(options.width / 2);
                  let plot: PlotState = { options, beds: Array.from({ length: half }, (_, column) => ({ x: column, y: options.rows - 1 })), queue: [], picked: null, count: Math.max(options.width, 3) };
                  events.push({ type: "sow", at: getRequiredItem(plot.beds, 0) });
                  const spot = getSpareItem(plot.beds);
                  if (spot === null) return { state: plot, events };
                  plot = { ...plot, picked: spot };
                  return { state: plot, events };
                }
                """

        Scenario: a creation starts a new state, in rust
            When I write the hyway item "new plot" in rust
            Then the written text should be:
                """
                    /// Starts a plot.
                    ///
                    /// # Panics
                    ///
                    /// When a number does not fit in the type it is turned into.
                    #[must_use]
                    pub fn new(options: Options) -> (Self, Vec<PlotEvent>) {
                        let mut events = Vec::new();
                        let half = options.width / 2;
                        let mut state = Self { options, beds: (0..half).map(|column| Cell { x: i64::from(column), y: i64::from(options.rows - 1) }).collect(), queue: VecDeque::new(), picked: None, count: usize::try_from(options.width.max(3)).expect("the number fits in a usize") };
                        events.push(PlotEvent::Sow { at: state.beds[0] });
                        let spot = spare_item(&state.beds).copied();
                        let Some(spot) = spot else {
                            return (state, events);
                        };
                        state.picked = Some(spot);
                        (state, events)
                    }
                """

        Scenario: a creation need not take a field by its name, in typescript
            When I write the hyway item "chosen plot" in typescript
            Then the written text should be:
                """
                export function chosenPlot(chosen: Options): PlotState {
                  const plot: PlotState = { options: chosen, beds: [], queue: [], picked: null, count: 0 };
                  return plot;
                }
                """

        Scenario: a creation need not take a field by its name, in rust
            When I write the hyway item "chosen plot" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn chosen_plot(chosen: Options) -> Self {
                        Self { options: chosen, beds: Vec::new(), queue: VecDeque::new(), picked: None, count: 0 }
                    }
                """

        Scenario: a transition that takes a value under a field's name changes the state it is given, in typescript
            When I write the hyway item "replant" in typescript
            Then the written text should be:
                """
                export function replant(state: PlotState, picked: Cell): PlotState {
                  return { ...state, beds: [...state.beds, picked] };
                }
                """

        Scenario: a transition that takes a value under a field's name changes the state it is given, in rust
            When I write the hyway item "replant" in rust
            Then the written text should be:
                """
                    pub fn replant(&mut self, picked: Cell) {
                        self.beds.push(picked);
                    }
                """

        Scenario Outline: <item> in typescript: <case>
            When I write the hyway item "<item>" in typescript
            Then the written text should be:
                """
                export function <name>(state: PlotState): <type> {
                  return <value>;
                }
                """

            Examples:
                | item    | case                               | name       | type     | value                                                                  |
                | area    | sums, products and remainders      | getArea    | number   | state.options.width * state.options.rows + (state.count % 3) - 1       |
                | reach   | a negation, a field and the lesser | getReach   | number   | Math.min(-state.options.shift, getRequiredItem(state.beds, 0).x)       |
                | columns | a list made from a list            | getColumns | number[] | state.beds.map((bed) => bed.x / 2)                                     |
                | halved  | a number divided down              | getHalved  | number   | Math.floor(state.options.shift / 2)                                    |

        Scenario Outline: <item> in rust: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn <item>(&self) -> <type> {
                        <value>
                    }
                """

            Examples:
                | item    | case                               | type     | value                                                   |
                | reach   | a negation, a field and the lesser | i64      | (-self.options.shift).min(self.beds[0].x)               |
                | columns | a list made from a list            | Vec<i64> | self.beds.iter().copied().map(\|bed\| bed.x / 2).collect() |

        Scenario Outline: <item> in rust turns a number into the type it is wanted in: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When a number does not fit in the type it is turned into.
                    #[must_use]
                    pub fn <item>(&self) -> <type> {
                        <value>
                    }
                """

            Examples:
                | item | case                                         | type       | value                                                                                                                                                                             |
                | area | only the side of another type                | usize      | usize::try_from(self.options.width * self.options.rows).expect("the number fits in a usize") + self.count % 3 - 1                                                                 |
                | pace | each side, into the type the item is written as | u32     | u32::try_from(self.options.shift).expect("the number fits in a u32") - u32::try_from(self.options.rows).expect("the number fits in a u32")                                        |
                | shut | an input, and each item of a list made for one | Vec<usize> | free_slots(u32::try_from(self.count).expect("the number fits in a u32"), self.beds.iter().copied().map(\|bed\| usize::try_from(bed.y).expect("the number fits in a usize")).collect::<Vec<_>>()) |

        Scenario: a list of another number type is made anew for the export that takes it, in rust
            When I write the hyway item "open" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When a number does not fit in the type it is turned into.
                    #[must_use]
                    pub fn open(&self) -> Vec<usize> {
                        let taken: Vec<_> = self.beds.iter().copied().map(|bed| bed.x).collect();
                        free_slots(u32::try_from(self.options.width).expect("the number fits in a u32"), taken.iter().map(|&item| usize::try_from(item).expect("the number fits in a usize")).collect::<Vec<_>>())
                    }
                """

        Scenario: a number added to a field is turned into the field's type, in rust
            When I write the hyway item "grow" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When a number does not fit in the type it is turned into.
                    pub fn grow(&mut self) {
                        self.count += usize::try_from(self.options.rows).expect("the number fits in a usize");
                    }
                """

        Scenario: the type one language writes a value as leaves the others as they were
            When I write the hyway item "pace" in typescript
            Then the written text should be:
                """
                export function getPace(state: PlotState): number {
                  return state.options.shift - state.options.rows;
                }
                """

        Scenario: a list made from a run of numbers, each a new value, in typescript
            When I write the hyway item "spread" in typescript
            Then the written text should be:
                """
                export function getSpread(state: PlotState): Cell[] {
                  const row = 1;
                  return Array.from({ length: state.options.width }, (_, column) => ({ x: column, y: row }));
                }
                """

        Scenario: a list made from a run of numbers, each a new value, in rust
            When I write the hyway item "spread" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn spread(&self) -> Vec<Cell> {
                        let row = 1;
                        (0..self.options.width).map(|column| Cell { x: i64::from(column), y: row }).collect()
                    }
                """

        Scenario: an item's native block is its code in that language, in typescript
            When I write the hyway item "by hand" in typescript
            Then the written text should be:
                """
                /** Counts the beds. */
                export function byHand(state: PlotState): number {
                  return state.beds.length;
                }
                """

        Scenario: an item's native block is its code in that language, blank lines and all, in rust
            When I write the hyway item "by hand" in rust
            Then the written text should be:
                """
                    /// Counts the beds.
                    #[must_use]
                    pub fn by_hand(&self) -> usize {
                        let beds = &self.beds;

                        beds.len()
                    }
                """

        Scenario Outline: <case> cannot be written yet
            Then writing the hyway item "<item>" in <language> should fail with '<message>'

            Examples:
                | case                                    | item      | language   | message                                                                     |
                | a new state with a field left unset     | bare plot | typescript | hyway cannot write "bare plot": it does not set "queue" before the state is used |
                | a new state with a field unset, in rust | bare plot | rust       | hyway cannot write "bare plot": it does not set "queue" before the state is used |
                | a new state done to the state           | start over | typescript | hyway cannot do "bare plot" to a state: it starts a new one                |
                | a new state done to the state, in rust  | start over | rust      | hyway cannot do "bare plot" to a state: it starts a new one                 |
                | a run of numbers that starts above 0    | late      | typescript | hyway cannot write "up to" yet, but from 0                                  |
                | a run of numbers by itself              | run       | typescript | hyway cannot write "up to" yet, but as the list of an "each"                |
                | a run of numbers by itself, in rust     | run       | rust       | hyway cannot write "up to" yet, but as the list of an "each"                |
                | a whole number as one with a fraction, in rust | share | rust     | hyway cannot turn i32 into f64 in rust yet                                  |
                | an integer divided down, in rust        | halved    | rust       | hyway cannot write "divided down by" in rust yet, but for two counts        |

    Rule: A game's whole file is its description, its imports, its types and its items

        Background:
            Given the hyway game:
                """
                # Pond

                A pond of fish.
                Feed them and they gather.

                ## options (*)

                    size: { type: count, default: 3, rust: u32 }
                    deep:
                        type: yes or no
                        default: yes
                        about: Whether fish can hide.
                    depth: { type: number, default: 1.5 }

                ## mood (|)

                    calm: Still water.
                    wild:
                        about: Waves.
                        rust: Stormy

                ## pond event (!)

                What the pond reports.

                    feed:
                        at: spot
                        left: { type: count, rust: u32 }
                    drain: {}

                ## pond state ($)

                    options
                    fish:
                        type: list of spot
                        about: Oldest first.
                    mood
                    last: spot or nothing

                ## Layout

                    typescript:
                        names:
                            result: PondResult
                    rust:
                        features:
                            web: bindings
                        names:
                            chance: "&mut impl Chance"
                """
            And the hyway wrapping:
                """
                # spot (@)

                    x: integer
                    y: integer

                    Wraps
                        In typescript, GridSpot from pond/core
                        In typescript, equal by isSameSpot from pond/core
                        In rust, GridSpot from pond_core::spots
                """
            And the hyway wrapping:
                """
                # chance (@)

                    Wraps
                        In typescript, written as () => number
                        In rust, Chance from pond_core::luck
                            written as &mut impl Chance
                """
            And the hyway wrapping:
                """
                # near spot (%)

                    Where _spot_
                    Providing *spot*

                    Wraps
                        In typescript, getNearSpot from pond/core
                        In rust, near_spot from pond_core::spots
                """
            And the hyway wrapping:
                """
                # far spot (%)

                    Where _spot_
                    Providing *spot*

                    Wraps
                        In typescript, getFarSpot from pond/core
                        In rust, far_spot from pond_core::spots
                """
            And the hyway topic:
                """
                # Pond feeding

                ## feed (#)

                Feeds the fish at a spot.

                    Where _spot_
                    And _chance_
                    Then stop when fish has spot
                    add near spot of spot to fish
                    emit feed with at -> spot, left -> size

                ## empty (?)

                    Then give last is nothing
                """

        Scenario: a whole file in typescript
            When I write the hyway file in typescript
            Then the written text should be:
                """
                /**
                 * A pond of fish.
                 * Feed them and they gather.
                 */

                import { getNearSpot, isSameSpot } from "pond/core";
                import type { GridSpot as Spot } from "pond/core";

                export type { Spot };
                export type Chance = () => number;

                export interface Options {
                  size: number;
                  /** Whether fish can hide. */
                  deep: boolean;
                  depth: number;
                }

                /** The options a game has unless told otherwise; spread them under the ones to change. */
                export const DEFAULT_OPTIONS: Options = {
                  size: 3,
                  deep: true,
                  depth: 1.5,
                };

                export type Mood = "calm" | "wild";

                /** What the pond reports. */
                export type PondEvent =
                  | { type: "feed"; at: Spot; left: number }
                  | { type: "drain" };

                export interface PondState {
                  options: Options;
                  /** Oldest first. */
                  fish: Spot[];
                  mood: Mood;
                  last: Spot | null;
                }

                export interface PondResult {
                  state: PondState;
                  events: PondEvent[];
                }

                /** Feeds the fish at a spot. */
                export function feed(state: PondState, spot: Spot, chance: Chance): PondResult {
                  const events: PondEvent[] = [];
                  let pond = state;
                  if (pond.fish.some((each) => isSameSpot(each, spot))) return { state: pond, events };
                  pond = { ...pond, fish: [...pond.fish, getNearSpot(spot)] };
                  events.push({ type: "feed", at: spot, left: pond.options.size });
                  return { state: pond, events };
                }

                export function isEmpty(state: PondState): boolean {
                  return state.last === null;
                }

                """

        Scenario: a whole file in rust
            When I write the hyway file in rust
            Then the written text should be:
                """
                //! A pond of fish.
                //! Feed them and they gather.

                #[cfg(feature = "web")]
                pub mod bindings;

                use pond_core::spots::near_spot;

                pub use pond_core::luck::Chance;
                pub use pond_core::spots::GridSpot as Spot;

                #[derive(Clone, Copy, Debug, PartialEq)]
                pub struct Options {
                    pub size: u32,
                    /// Whether fish can hide.
                    pub deep: bool,
                    pub depth: f64,
                }

                impl Default for Options {
                    fn default() -> Self {
                        Self {
                            size: 3,
                            deep: true,
                            depth: 1.5,
                        }
                    }
                }

                #[derive(Clone, Copy, Debug, PartialEq, Eq)]
                pub enum Mood {
                    Calm,
                    Stormy,
                }

                /// What the pond reports.
                #[derive(Clone, Copy, Debug, PartialEq, Eq)]
                pub enum PondEvent {
                    Feed { at: Spot, left: u32 },
                    Drain,
                }

                #[derive(Clone, Debug, PartialEq)]
                pub struct PondState {
                    pub options: Options,
                    /// Oldest first.
                    pub fish: Vec<Spot>,
                    pub mood: Mood,
                    pub last: Option<Spot>,
                }

                impl PondState {
                    /// Feeds the fish at a spot.
                    pub fn feed(&mut self, spot: Spot, chance: &mut impl Chance) -> Vec<PondEvent> {
                        let mut events = Vec::new();
                        if self.fish.contains(&spot) {
                            return events;
                        }
                        self.fish.push(near_spot(spot));
                        events.push(PondEvent::Feed { at: spot, left: self.options.size });
                        events
                    }

                    #[must_use]
                    pub fn is_empty(&self) -> bool {
                        self.last.is_none()
                    }
                }

                """

        Scenario Outline: an option with no default cannot be written in <language>
            Given the hyway game:
                """
                # Pond

                ## options (*)

                    size: count

                ## pond state ($)

                    options
                """
            Then writing the hyway file in <language> should fail with 'hyway cannot write the option "size": it has no default'

            Examples:
                | language   |
                | typescript |
                | rust       |

        Scenario: a game that names no wrapped export uses none, and a state that holds text is not copied, in rust
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    size: { type: count, default: 1 }

                ## sign state ($)

                    options
                    label: text
                """
            And the hyway topic:
                """
                # Sign reading

                ## small (?)

                    Then give size is 1
                """
            When I write the hyway file in rust
            Then the written text should be:
                """
                #[derive(Clone, Copy, Debug, PartialEq, Eq)]
                pub struct Options {
                    pub size: usize,
                }

                impl Default for Options {
                    fn default() -> Self {
                        Self {
                            size: 1,
                        }
                    }
                }

                #[derive(Clone, Debug, PartialEq, Eq)]
                pub struct SignState {
                    pub options: Options,
                    pub label: String,
                }

                impl SignState {
                    #[must_use]
                    pub fn is_small(&self) -> bool {
                        self.options.size == 1
                    }
                }

                """

        Scenario: a game that reports nothing has no result in typescript
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    size: { type: count, default: 1 }

                ## sign state ($)

                    options
                """
            And the hyway topic:
                """
                # Sign reading

                ## small (?)

                    Then give size is 1
                """
            When I write the hyway file in typescript
            Then the written text should be:
                """
                export interface Options {
                  size: number;
                }

                /** The options a game has unless told otherwise; spread them under the ones to change. */
                export const DEFAULT_OPTIONS: Options = {
                  size: 1,
                };

                export interface SignState {
                  options: Options;
                }

                export function isSmall(state: SignState): boolean {
                  return state.options.size === 1;
                }

                """

        Scenario Outline: the topics are written in <order>, in <language>
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    size: { type: count, default: 1 }

                ## sign state ($)

                    options

                ## Layout

                    <topics>
                    typescript:
                        module: index
                """
            And the hyway topic:
                """
                # Sign reading

                ## small (?)

                    Then give size is 1
                """
            And the game's other topic:
                """
                # Sign writing

                ## blank (?)

                    Then give size is 0
                """
            And the game's other topic:
                """
                # Sign fine print

                ## large (?)

                    Then give size is 9
                """
            When I write the hyway file in <language>
            Then the written text should name "<names>" in that order

            Examples:
                | order                                        | language   | topics                               | names                  |
                | the order the layout lists them              | typescript | topics: fine print, writing, reading | isLarge,isBlank,isSmall |
                | the order the layout lists them              | rust       | topics: fine print, writing, reading | is_large,is_blank,is_small |
                | the order given after the ones listed        | typescript | topics: writing                      | isBlank,isSmall,isLarge |
                | the order given when the layout lists none   | typescript | rust: {}                             | isSmall,isBlank,isLarge |

        Scenario: a topic the layout lists and the game does not have
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    size: { type: count, default: 1 }

                ## sign state ($)

                    options

                ## Layout

                    topics: painting
                """
            Then writing the hyway file in typescript should fail with 'hyway cannot find the topic "painting"'

    Rule: What cannot be written yet fails by name

        Background:
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    limit: { type: count, default: 3 }

                ## mode (|)

                    off: Dark.
                    on: Lit.

                ## lamp state ($)

                    mode
                    presses: list of count
                    locked: yes or no
                    total: count
                    last: count or nothing
                """
            And the hyway wrapping:
                """
                # within limit (?)

                    Where _value_ is *count*
                    And _limit_ is *count*

                    Wraps
                        In typescript, isWithinLimit from hyway/core
                        In rust, is_within_limit from hyway_core::math
                """

        Scenario Outline: <case>
            Given the hyway topic:
                """
                # Lamp switching

                ## unwrapped (?)

                    Where _count_

                ## press (#)

                    Where _count_
                    Providing yes or no
                    Then <sentence>

                ## peek (~%)

                    Providing yes or no
                    Then <sentence>
                """
            Then writing the hyway item "<item>" in <language> should fail with '<message>'

            Examples:
                | case                                         | sentence                        | item  | language   | message                                                                           |
                | an item that is not there                    | give yes                        | jump  | typescript | hyway cannot find an item called "jump"                                           |
                | a sentence hyway does not know yet           | shout loudly                    | press | typescript | hyway cannot read this sentence yet: "shout loudly"                               |
                | a sentence hyway does not know, in rust      | shout loudly                    | press | rust       | hyway cannot read this sentence yet: "shout loudly"                               |
                | an item that is a choice                     | give yes                        | mode  | typescript | hyway cannot write "mode" yet                                                     |
                | a name out of scope, in typescript           | give no when missing            | press | typescript | hyway cannot find the name "missing"                                              |
                | a name out of scope, in rust                 | give no when missing            | press | rust       | hyway cannot find the name "missing"                                              |
                | a phrase with no typescript export           | give no when unwrapped of count | press | typescript | hyway cannot find the typescript export of "unwrapped"                            |
                | a phrase with no rust export                 | give no when unwrapped of count | press | rust       | hyway cannot find the rust export of "unwrapped"                                  |
                | a change to an option                        | set limit to count              | press | typescript | hyway cannot change "limit": it is not a field of the state                       |
                | a change to a name that is not there         | set missing to count            | press | rust       | hyway cannot find the name "missing"                                              |
                | adding to what is not a list or number       | add count to mode               | press | rust       | hyway cannot add to "mode": it is a mode, not a list or a number                  |
                | a value of the wrong type                    | set locked to count             | press | typescript | hyway cannot write "set locked to count": the value is a count, not a yes or no   |
                | a value of the wrong type for a list         | add locked to presses           | press | rust       | hyway cannot write "add locked to presses": the value is a yes or no, not a count |
                | a wrong type where nothing may be            | set last to locked              | press | rust       | hyway cannot write "set last to locked": the value is a yes or no, not a count    |
                | a transition done that is not there          | do vanish                       | press | typescript | hyway cannot find an item called "vanish"                                         |
                | a transition done that is not there, in rust | do vanish                       | press | rust       | hyway cannot find an item called "vanish"                                         |
                | an event in a game with no events            | emit burn out                   | press | typescript | hyway cannot find the events the game reports                                               |
                | an event in a game with no events, in rust   | emit burn out                   | press | rust       | hyway cannot find the events the game reports                                               |
                | a change inside a function                   | set locked to yes               | peek  | typescript | hyway cannot write "set locked to yes" in "peek"                                  |
                | a change inside a function, in rust          | set locked to yes               | peek  | rust       | hyway cannot write "set locked to yes" in "peek"                                  |

        Scenario Outline: a condition too long for one line is left for <formatter> to lay out, in <language>
            Given the hyway topic:
                """
                # Lamp switching

                ## press (#)

                    Where _count_
                    Providing yes or no
                    Then give no when within limit of count, limit or within limit of limit, count or locked or locked
                """
            When I write the hyway item "press" in <language>
            Then the written text should hold:
                """
                <line>
                """

            Examples:
                | language   | formatter | line                                                                                                                                  |
                | typescript | Prettier  | if (isWithinLimit(count, state.options.limit) \|\| isWithinLimit(state.options.limit, count) \|\| state.locked \|\| state.locked) {     |
                | rust       | rustfmt   | if is_within_limit(count, self.options.limit) \|\| is_within_limit(self.options.limit, count) \|\| self.locked \|\| self.locked {     |

        Scenario Outline: a game with no <kind> cannot be written from
            Given the hyway game:
                """
                # Lamp

                ## <heading>

                    limit: { type: count, default: 3 }
                """
            And the hyway topic:
                """
                # Lamp switching

                ## reset (#)

                    Then set limit to limit
                """
            Then writing the hyway item "reset" in typescript should fail with "<message>"

            Examples:
                | kind    | heading        | message                                |
                | state   | options (*)    | hyway cannot find the game's state     |
                | options | lamp state ($) | hyway cannot find the game's options   |
