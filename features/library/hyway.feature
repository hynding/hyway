@typescript
Feature: The hyway language

    Rule: A topic file writes the feature file its game already has

        Scenario Outline: snake <topic> writes its feature
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/<topic>.hyway"
            When I write the feature of the hyway topic for "typescript,rust"
            Then the written text should be the file "features/games/snake/<topic>.feature"

            Examples:
                | topic      |
                | steering   |
                | movement   |
                | eating     |
                | collisions |

    Rule: An item is written as the code its game already has

        Scenario Outline: set direction is written as snake's own <language>
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/steering.hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the hyway item "set direction" in <language>
            Then the file "<file>" should hold the written text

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
                  lamp = { ...lamp, last: lamp.total };
                  lamp = { ...lamp, locked: false };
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
                  lamp = { ...lamp, last: kept };
                  lamp = { ...lamp, presses: [count, ...lamp.presses] };
                  lamp = { ...lamp, presses: lamp.presses.slice(0, -1) };
                  lamp = { ...lamp, queue: lamp.queue.slice(1) };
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

        Scenario Outline: a condition too long for one line cannot be laid out yet in <language>
            Given the hyway topic:
                """
                # Lamp switching

                ## press (#)

                    Where _count_
                    Providing yes or no
                    Then give no when within limit of count, limit or within limit of limit, count or locked or locked
                """
            Then writing the hyway item "press" in <language> should fail with '<message>'

            Examples:
                | language   | message                                                                                                                                                                  |
                | typescript | hyway cannot lay out this line yet: "if (isWithinLimit(count, state.options.limit) \|\| isWithinLimit(state.options.limit, count) \|\| state.locked \|\| state.locked) {" |
                | rust       | hyway cannot lay out this line yet: "if is_within_limit(count, self.options.limit) \|\| is_within_limit(self.options.limit, count) \|\| self.locked \|\| self.locked {"   |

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
