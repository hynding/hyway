@typescript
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
