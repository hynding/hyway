@typescript @rust
Feature: Written-out code that does no work it need not

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Yard

            ## options (*)

                tracks: { type: count, default: 8 }

            ## yard state ($)

                options
                train:
                    type: list of count
                    rust: VecDeque<usize>
                parked: list of count
                moves: count
            """

    Rule: Rust changes the ends of a list in place

        Background:
            Given the hyway topic:
                """
                # Yard shunting

                ## pull (#)

                    Where _next_ is *count*
                    And _held_ is *yes or no*
                    Then let _rest_ be train when held, otherwise train without its last
                    when rest has next
                        add 1 to moves
                        stop
                    set train to next followed by rest

                ## couple (#)

                    Where _next_ is *count*
                    Then set train to next followed by train

                ## turn (#)

                    Then set train to last of train followed by train without its last

                ## count (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its last
                    set moves to length of rest
                    set train to next followed by rest

                ## swap (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its last
                    add next to train
                    set train to next followed by rest

                ## cut (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its first
                    set train to next followed by rest

                ## push (#)

                    Where _next_ is *count*
                    Then set parked to next followed by parked
                """

        Scenario: the start of a list that is searched and then put back is its length
            When I write the hyway item "pull" in rust
            Then the written text should be:
                """
                    pub fn pull(&mut self, next: usize, held: bool) {
                        let rest_length = if held { self.train.len() } else { self.train.len() - 1 };
                        if self.train.range(..rest_length).any(|each| *each == next) {
                            self.moves += 1;
                            return;
                        }
                        self.train.truncate(rest_length);
                        self.train.push_front(next);
                    }
                """

        Scenario: an item goes before a list that stays where it is
            When I write the hyway item "couple" in rust
            Then the written text should be:
                """
                    pub fn couple(&mut self, next: usize) {
                        self.train.push_front(next);
                    }
                """

        Scenario: an item read from the end that is dropped is read first
            When I write the hyway item "turn" in rust
            Then the written text should be:
                """
                    pub fn turn(&mut self) {
                        self.train.push_front(self.train[self.train.len() - 1]);
                        self.train.pop_back();
                    }
                """

        Scenario Outline: a list is made anew when <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item  | case                                       | text                                                                                |
                | count | its start is read for more than a search   | let rest: Vec<_> = self.train.iter().take(self.train.len() - 1).copied().collect(); |
                | swap  | it changes before its start is put back    | let rest: Vec<_> = self.train.iter().take(self.train.len() - 1).copied().collect(); |
                | cut   | what is put back is not its start          | let rest: Vec<_> = self.train.iter().skip(1).copied().collect();                    |
                | push  | it is not kept in a list open at both ends | self.parked = std::iter::once(next).chain(self.parked.clone()).collect();           |

    Rule: TypeScript copies a list once to put an item before the start of it

        Background:
            Given the hyway topic:
                """
                # Yard shunting

                ## pull (#)

                    Where _next_ is *count*
                    And _held_ is *yes or no*
                    Then let _rest_ be train when held, otherwise train without its last
                    when rest has next
                        add 1 to moves
                        stop
                    set train to next followed by rest

                ## shunt (#)

                    Where _next_ is *count*
                    Then set train to next followed by train without its last

                ## couple (#)

                    Where _next_ is *count*
                    Then set train to next followed by train

                ## count (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its last
                    set moves to length of rest
                    set train to next followed by rest

                ## swap (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its last
                    add next to train
                    set train to next followed by rest

                ## cut (#)

                    Where _next_ is *count*
                    Then let _rest_ be train without its first
                    set train to next followed by rest

                ## join (#)

                    Where _next_ is *count*
                    And _cars_ is list of *count*
                    Then let _rest_ be cars without its last
                    set train to next followed by rest
                """

        Scenario: the start of a list that is searched and then put back is its length
            When I write the hyway item "pull" in typescript
            Then the written text should be:
                """
                export function pull(state: YardState, next: number, held: boolean): YardState {
                  let yard = state;
                  const restLength = held ? yard.train.length : yard.train.length - 1;
                  if (yard.train.some((each, index) => index < restLength && each === next)) {
                    yard = { ...yard, moves: yard.moves + 1 };
                    return yard;
                  }
                  yard = { ...yard, train: getPrependedItems(next, yard.train, restLength) };
                  return yard;
                }
                """

        Scenario Outline: <item>: <case>
            When I write the hyway item "<item>" in typescript
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item   | case                                                | text                                                                |
                | shunt  | the start of a list is not made first               | train: getPrependedItems(next, state.train, state.train.length - 1) |
                | couple | a whole list is spread                              | train: [next, ...state.train]                                       |
                | count  | a start that is read for more than a search is made | const rest = yard.train.slice(0, -1);                               |
                | swap   | a start is made when the list changes meanwhile     | const rest = yard.train.slice(0, -1);                               |
                | cut    | what is not the start is made                       | const rest = yard.train.slice(1);                                   |
                | join   | the start of a list not of the state is made        | const rest = cars.slice(0, -1);                                     |

    Rule: Rust hands on a list that is gone through once without collecting it

        Background:
            Given the hyway topic:
                """
                # Yard finding

                ## free track (%)

                    Where _random_
                    Providing *count* or nothing
                    Then let _taken_ be each _car_ in train as car + 1
                    let _track_ be random unoccupied index of tracks, taken, random
                    give nothing when track is nothing
                    give track + 1

                ## free tracks (%)

                    Providing list of *count*
                    Then give unoccupied indices of tracks, parked

                ## other tracks (%)

                    Providing list of *count*
                    Then let _taken_ be those _car_ in train where car is moves
                    give unoccupied indices of tracks, taken

                ## busy (%)

                    Providing *count*
                    Then let _taken_ be each _car_ in train as car + 1
                    let _free_ be unoccupied indices of tracks, taken
                    give length of free + length of taken
                """

        Scenario: a list made for one export is made as the export asks for it, and nothing is given for nothing
            When I write the hyway item "free track" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn free_track(&self, random: Random) -> Option<usize> {
                        let taken = self.train.iter().copied().map(|car| car + 1);
                        let track = random_unoccupied_index(self.options.tracks, taken, random);
                        let track = track?;
                        Some(track + 1)
                    }
                """

        Scenario Outline: <item>: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item         | case                                    | text                                                                           |
                | free tracks  | a list of the state is read where it is | unoccupied_indices(self.options.tracks, self.parked.iter().copied())           |
                | other tracks | the items a condition holds for         | let taken = self.train.iter().copied().filter(\|&car\| car == self.moves);     |
                | other tracks | an iterator is handed on as it is       | unoccupied_indices(self.options.tracks, taken)                                 |
                | busy         | a list that is read again is collected  | let taken: Vec<_> = self.train.iter().copied().map(\|car\| car + 1).collect(); |

    Rule: Rust collects a list only where something needs all of it

        Background:
            Given the hyway topic:
                """
                # Yard sorting

                ## siding (@)

                    cars: list of count
                    tracks: count

                ## longest (%)

                    Providing list of *count*
                    Then let _moved_ be each _car_ in train as car + moves
                    let _long_ be those _car_ in moved where car > tracks
                    let _short_ be those _car_ in parked where car < tracks
                    give long followed by short

                ## has long (?)

                    Then let _moved_ be each _car_ in train as car + moves
                    give any _car_ in moved where car > tracks

                ## twice (%)

                    Providing list of *count*
                    Then let _moved_ be each _car_ in train as car + moves
                    give moved followed by moved

                ## drawn (%)

                    Where _random_
                    Providing list of *count*
                    Then let _drawn_ be each _car_ in train as random integer of 0, car, random
                    give those _car_ in drawn where car > tracks

                ## later (#)

                    Then let _moved_ be each _car_ in train as car + moves
                    add 1 to moves
                    set parked to those _car_ in moved where car > tracks

                ## siding at (%)

                    Where _place_ is *count*
                    Providing *siding*
                    Then give a siding with cars -> parked, tracks -> place

                ## full sidings (%)

                    Providing list of *siding*
                    Then let _sidings_ be each _place_ in 0 up to tracks as siding at of place
                    give those _siding_ in sidings where cars of siding is not empty

                ## all sidings (%)

                    Where _others_ is list of *siding*
                    Providing list of *siding*
                    Then let _sidings_ be each _place_ in 0 up to tracks as siding at of place
                    let _count_ be length of sidings
                    give others followed by sidings when count > 1
                    give sidings followed by others

                ## high cars (%)

                    Providing list of *count*
                    Then give those _car_ in longest where car > 1
                """

        Scenario: lists made and gone through once are one pass over what they are made of
            When I write the hyway item "longest" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn longest(&self) -> Vec<usize> {
                        let moved = self.train.iter().copied().map(|car| car + self.moves);
                        let long = moved.filter(|&car| car > self.options.tracks);
                        let short = self.parked.iter().copied().filter(|&car| car < self.options.tracks);
                        long.chain(short).collect()
                    }
                """

        Scenario: a list of values that are not copied is sifted without cloning what it keeps
            When I write the hyway item "full sidings" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn full_sidings(&self) -> Vec<Siding> {
                        let sidings = (0..self.options.tracks).map(|place| self.siding_at(place));
                        sidings.filter(|siding| !siding.cars.is_empty()).collect()
                    }
                """

        Scenario Outline: <item>: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item        | case                                                  | text                                                                          |
                | has long    | a search takes the items as they are made             | moved.any(\|car\| car > self.options.tracks)                                  |
                | twice       | a list gone through twice is collected                | let moved: Vec<_> = self.train.iter().copied()                                |
                | drawn       | what is drawn at random is drawn where it is written  | let drawn: Vec<_> = self.train.iter().copied()                                |
                | later       | a list is made before the state changes               | let moved: Vec<_> = self.train.iter().copied()                                |
                | all sidings | a list nothing reads later is handed over             | sidings.into_iter().chain(others.iter().cloned()).collect()                   |
                | high cars   | the items of a list a call makes are taken out of it  | self.longest().into_iter().filter(\|&car\| car > 1).collect()                 |

    Rule: Rust lends a part of a value that stays as it is

        Background:
            Given the hyway topic:
                """
                # Yard sidings

                ## siding (@)

                    cars: list of count
                    tracks: count

                ## free (%)

                    Where _siding_
                    Providing *count*
                    Then let _held_ be cars of siding
                    give tracks of siding - length of held

                ## held (%)

                    Where _siding_
                    Providing list of *count*
                    Then let _held_ be cars of siding
                    give held

                ## parked siding (%)

                    Providing *siding*
                    Then give a siding with cars -> parked, tracks -> moves

                ## kept (%)

                    Providing list of *siding*
                    Then let _found_ be parked siding
                    let _held_ be cars of found
                    let _other_ be a siding with cars -> held, tracks -> 1
                    let _both_ be each _place_ in 0 up to 2 as found
                    give other followed by both
                """

        Scenario Outline: <item>: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item | case                                             | text                                                |
                | free | a list in an input is read where it is           | let held = &siding.cars;                            |
                | held | what is given is a copy of what was lent         | held.to_vec()                                       |
                | kept | a value that is still read is not lent from      | let held = found.cars.clone();                      |

    Rule: TypeScript makes lists one from another in one loop

        Background:
            Given the hyway topic:
                """
                # Yard sorting

                ## siding (@)

                    cars: list of count
                    tracks: count

                ## siding at (%)

                    Where _place_ is *count*
                    Providing *siding*
                    Then give a siding with cars -> parked, tracks -> place

                ## full sidings (%)

                    Providing list of *siding*
                    Then let _sidings_ be each _place_ in 0 up to tracks as siding at of place
                    give those _siding_ in sidings where cars of siding is not empty

                ## long lengths (%)

                    Providing *count*
                    Then let _full_ be those _car_ in train where car > 0 or moves > 0
                    let _long_ be those _wagon_ in full where wagon > tracks
                    let _lengths_ be each _found_ in long as found * 2
                    give length of lengths

                ## doubled (%)

                    Providing list of *count*
                    Then let _long_ be those _car_ in train where car > tracks
                    give each _found_ in long as found * 2

                ## places (%)

                    Providing list of *count*
                    Then give those _place_ in 0 up to tracks where train has place

                ## has gap (?)

                    Then give any _place_ in 0 up to tracks where not train has place

                ## has all (?)

                    Then let _wanted_ be each _car_ in parked as car + 1
                    give every _found_ in wanted where train has found

                ## twice (%)

                    Providing list of *count*
                    Then let _moved_ be each _car_ in train as car + moves
                    let _long_ be those _found_ in moved where found > tracks
                    give moved followed by long

                ## hidden (%)

                    Where _found_ is *count*
                    Providing list of *count*
                    Then let _moved_ be each _car_ in train as car + found
                    give those _found_ in moved where found > tracks

                ## drawn (%)

                    Where _random_
                    Providing list of *count*
                    Then let _low_ be each _car_ in train as random integer of 0, car, random
                    give each _drawn_ in low as random integer of 0, drawn, random

                ## plain (%)

                    Providing list of *count*
                    Then give those _car_ in train where car > tracks
                """

        Scenario: a list is sifted while it is made
            When I write the hyway item "full sidings" in typescript
            Then the written text should be:
                """
                export function getFullSidings(state: YardState): Siding[] {
                  const sidings: Siding[] = [];
                  for (let place = 0; place < state.options.tracks; place++) {
                    const siding = getSidingAt(state, place);
                    if (siding.cars.length !== 0) sidings.push(siding);
                  }
                  return sidings;
                }
                """

        Scenario: an item that is kept goes by its first name, and conditions one after the other are one
            When I write the hyway item "long lengths" in typescript
            Then the written text should be:
                """
                export function getLongLengths(state: YardState): number {
                  const lengths: number[] = [];
                  for (const car of state.train) {
                    if ((car > 0 || state.moves > 0) && car > state.options.tracks) lengths.push(car * 2);
                  }
                  return lengths.length;
                }
                """

        Scenario: a search in a run of numbers lists none of them
            When I write the hyway item "has gap" in typescript
            Then the written text should be:
                """
                export function hasGap(state: YardState): boolean {
                  for (let place = 0; place < state.options.tracks; place++) {
                    if (!state.train.includes(place)) return true;
                  }
                  return false;
                }
                """

        Scenario: a search in a list that is made for it stops making it once it knows
            When I write the hyway item "has all" in typescript
            Then the written text should be:
                """
                export function hasAll(state: YardState): boolean {
                  for (const car of state.parked) {
                    const found = car + 1;
                    if (!state.train.includes(found)) return false;
                  }
                  return true;
                }
                """

        Scenario Outline: <item>: <case>
            When I write the hyway item "<item>" in typescript
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item    | case                                                        | text                                                          |
                | doubled | a list of other values than the one it is made from         | const made: number[] = [];                                    |
                | places  | the numbers of a run that a condition holds for             | if (state.train.includes(place)) kept.push(place);            |
                | twice   | a list that is read twice is made                           | const long = moved.filter((found) =>                          |
                | hidden  | a name that would hide one still read keeps the lists apart | const moved = state.train.map((car) => car + found);          |
                | drawn   | lists drawn at random are drawn one after the other         | const low = state.train.map((car) => getRandomInteger(        |
                | plain   | a list that is only sifted is filtered                      | return state.train.filter((car) => car > state.options.tracks); |
