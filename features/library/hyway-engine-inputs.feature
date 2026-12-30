@typescript @rust
Feature: What a hyway game's engine takes from its host

    Rule: Options and inputs of more than one value cross as flat values

        Background:
            Given the hyway wrapping:
                """
                # spot (@)

                    x: integer
                    y: integer

                    Wraps
                        In typescript, GridSpot from pond/core
                        In rust, GridSpot from pond_core::spots
                """
            And the hyway game:
                """
                # Pond

                ## bank (|)

                    north bank: The shady one.
                    south bank: The sunny one.

                ## options (*)

                    width: { type: count, default: 8 }
                    banks: { type: list of bank, default: north bank }
                    hop limit: { type: count or nothing, default: 30 }
                    has frogs: { type: yes or no, default: no }

                ## spot pair (@)

                Two spots of the pond.

                    one: spot
                    other: spot

                ## pond event (!)

                    hop:
                        pair: spot pair
                    splash:
                        spots: list of spot

                ## pond state ($)

                    options
                    hops: count

                ## new pond (+)

                    Where _options_
                    Then set hops to 0

                ## hop (#)

                Hops from one spot to the other.

                    Where _spot pair_
                    And _steps_ is *count*
                    Then add steps to hops
                    emit hop with pair -> spot pair

                ## Engine

                    options: width, banks, hop limit, has frogs
                    reports: events
                    shows:
                        hops
                    does:
                        hop
                        restart: new pond
                """

        Scenario: the interface takes a shape whole
            When I write the game's interface in typescript
            Then the written text should hold:
                """
                hop(spotPair: SpotPair, steps: number): PondEvent[];
                """

        Scenario: the engine over the rust game hands the shape's numbers over one by one
            When I write the game's engine in rust
            Then the written text should hold:
                """
                hop(spotPairOneX: number, spotPairOneY: number, spotPairOtherX: number, spotPairOtherY: number, steps: number): Float64Array;
                """
            And the written text should hold:
                """
                hop: (spotPair, steps) => getPondEventList(game.hop(spotPair.one.x, spotPair.one.y, spotPair.other.x, spotPair.other.y, steps)),
                """

        Scenario: the bindings make the options of the flat values
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                #![expect(
                clippy::too_many_arguments,
                clippy::fn_params_excessive_bools,
                reason = "wasm-bindgen exports take flat values, not an options struct"
                )]
                """
            And the written text should hold:
                """
                pub fn new(width: usize, banks: Vec<String>, hop_limit: Option<usize>, has_frogs: bool) -> Game {
                let banks = banks.into_iter().filter_map(|word| parse_bank(&word)).collect();
                let options = Options { width, banks, hop_limit, has_frogs };
                let state = PondState::new_pond(options.clone());
                Game { state, options }
                }
                """

        Scenario: the bindings make the shape of its numbers
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                pub fn hop(&mut self, spot_pair_one_x: i64, spot_pair_one_y: i64, spot_pair_other_x: i64, spot_pair_other_y: i64, steps: usize) -> Vec<f64> {
                flat_events(&self.state.hop(SpotPair { one: Spot { x: spot_pair_one_x, y: spot_pair_one_y }, other: Spot { x: spot_pair_other_x, y: spot_pair_other_y } }, steps))
                }
                """

        Scenario: lists of shapes share what lays them out
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                push_each(flat, spots, push_spot);
                """

        Scenario Outline: the options start as the file says in <language>
            Given the hyway topic:
                """
                # Pond resting

                ## rested (?)

                    Then give hops is 0
                """
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                          |
                | typescript | banks: ["northBank"],         |
                | typescript | hopLimit: 30,                 |
                | typescript | hasFrogs: false,              |
                | rust       | banks: vec![Bank::NorthBank], |
                | rust       | hop_limit: Some(30),          |
                | rust       | has_frogs: false,             |

    Rule: An option no flat value can carry is refused by name

        Scenario Outline: <part> in <language>
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    label: { type: text, default: lamp }

                ## lamp state ($)

                    options
                    glow: count

                ## new lamp (+)

                    Where _options_
                    Then set glow to 0

                ## Engine

                    options: label
                    shows:
                        glow
                    does:
                        restart: new lamp
                """
            Then writing the game's <part> in <language> should fail with 'hyway cannot take the option "label", a text, through an engine yet'

            Examples:
                | part     | language |
                | engine   | rust     |
                | bindings | rust     |
