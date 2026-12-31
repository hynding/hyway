@typescript @rust
Feature: The hyway language's steps

    Rule: A game's hyway files write the test files its game already has

        Scenario Outline: <game>'s <language> <part> is written from its hyway files, whatever its layout
            Given the hyway game "games/<game>/hyway/game.hyway" with every topic under "games/<game>/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the game's <part> in <language>
            Then the file "games/<game>/<file>" should be the written text, whatever its layout

            Examples:
                | game      | part    | language   | file                             |
                | snake     | steps   | typescript | typescript/tests/game-steps.ts   |
                | snake     | parsing | typescript | typescript/tests/parsing.ts      |
                | snake     | world   | typescript | typescript/tests/world.ts        |
                | snake     | steps   | rust       | rust/tests/cucumber/steps/game.rs |
                | snake     | parsing | rust       | rust/tests/cucumber/parsing.rs   |
                | snake     | world   | rust       | rust/tests/cucumber/world.rs     |
                | snake     | runner  | typescript | typescript/cucumber.yaml         |
                | snake     | runner  | rust       | rust/tests/cucumber/main.rs      |
                | ice-slide | steps   | typescript | typescript/tests/game-steps.ts   |
                | ice-slide | parsing | typescript | typescript/tests/parsing.ts      |
                | ice-slide | world   | typescript | typescript/tests/world.ts        |
                | ice-slide | steps   | rust       | rust/tests/cucumber/steps/game.rs |
                | ice-slide | parsing | rust       | rust/tests/cucumber/parsing.rs   |
                | ice-slide | world   | rust       | rust/tests/cucumber/world.rs     |
                | ice-slide | runner  | typescript | typescript/cucumber.yaml         |
                | ice-slide | runner  | rust       | rust/tests/cucumber/main.rs      |

        Scenario Outline: a runner in <language> reads the features folder named after the game's title
            Given the hyway game:
                """
                # Ice pond

                ## options (*)

                    size: { type: count, default: 3 }

                ## pond state ($)

                    options
                """
            When I write the game's runner in <language>
            Then the written text should hold:
                """
                <line>
                """

            Examples:
                | language   | line                                                                                     |
                | typescript | - "../../../features/games/ice-pond/**/*.feature"                                        |
                | rust       | const FEATURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../features/games/ice-pond"); |
                | rust       | IcePondWorld::cucumber()                                                                 |
                | rust       | mod game;                                                                                |

    Rule: Each step is written in each language's own way

        Background:
            Given the hyway game:
                """
                # Pond

                A pond of fish.

                ## options (*)

                    size: { type: count, default: 3, rust: u32 }
                    deep: { type: yes or no, default: yes }

                ## mood (|)

                    calm: Still water.
                    wild:
                        about: Waves.
                        rust: Stormy

                ## pond event (!)

                    feed:
                        at: spot
                    drain: {}

                ## pond state ($)

                    options
                    fish:
                        type: list of spot
                        rust: VecDeque<Spot>
                    mood
                    fed: { type: count, rust: u32 }

                ## Layout

                    typescript:
                        names:
                            result: PondResult
                    rust:
                        names:
                            chance: "&mut impl Chance"
                            new pond: new

                ## Steps

                    Given the options
                        fill options from the table
                    Given a new pond with seed _seed_
                        let _chance_ be seeded chance of seed
                        let _luck_ be 7
                        do new pond with options
                    Given the fish are at _spots_
                        where _spots_ is list of *spot* written "x:y"
                        set fish to spots
                    Given the mood is _mood_
                        set mood to mood
                    Given _count_ fish were fed
                        set fed to count
                    When I feed the fish at _spot_
                        where _spot_ is *spot* written "x:y"
                        do feed with spot, chance
                    When I feed _times_ times at _spot_
                        where _spot_ is *spot* written "x:y"
                        each _turn_ in 0 up to times
                            do feed with spot, chance
                    When the pond calms after _moods_
                        each _mood_ in moods
                            do calm down with mood
                    Then the mood should be _expected_
                        expect mood is expected
                    Then the fish should be at _spots_
                        where _spots_ is list of *spot* written "x:y"
                        expect fish is spots
                    Then the events should include _expected_
                        expect events has expected
                    Then the events should not include _expected_
                        expect not events has expected
                    Then the pond should be crowded
                        expect crowded
                    Then the pond should not be fed
                        expect not fed is size
                    Then the pond should be lucky
                        expect length of fish is luck
                    Then the size should be _expected_
                        expect size is expected
                """
            And the hyway wrapping:
                """
                # spot (@)

                    x: { type: integer, rust: i32 }
                    y: { type: integer, rust: i32 }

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
                # seeded chance (%)

                    Where _seed_ is *count*
                    Providing *chance*

                    Wraps
                        In typescript, getSeededChance from pond/core
                        In rust, SeededChance from pond_core::luck
                            called as SeededChance::new(_seed_)
                            taking _seed_ as u64
                """
            And the hyway topic:
                """
                # Pond feeding

                ## new pond (+)

                    Where _options_
                    Then set fish to no spots
                    set mood to calm
                    set fed to 0

                ## feed (#)

                    Where _spot_
                    And _chance_
                    Then add spot to fish
                    emit feed with at -> spot

                ## calm down (#)

                    Where _wanted_ is *mood*
                    Then set mood to wanted

                ## crowded (?)

                    Then give fed is size
                """

        Scenario: typescript imports only what its steps name
            When I write the game's steps in typescript
            Then the written text should hold:
                """
                import assert from "node:assert/strict";
                import { Given, Then, When } from "@cucumber/cucumber";
                import type { DataTable } from "@cucumber/cucumber";
                import { getSeededChance } from "pond/core";
                import { calmDown, feed, isCrowded, newPond } from "../src/index.ts";
                import { moodName, parseMood, parseOptions, parseSpot, pondEventName, spotText } from "./parsing.ts";
                import type { PondWorld } from "./world.ts";

                Given("the options", function (this: PondWorld, table: DataTable) {
                this.options = parseOptions(table);
                });
                """

        Scenario: rust uses only what its steps name
            When I write the game's steps in rust
            Then the written text should hold:
                """
                use cucumber::gherkin::Step;
                use cucumber::{given, then, when};
                use game_pond::PondState;
                use pond_core::luck::SeededChance;

                use crate::parsing::{mood_name, parse_mood, parse_options, parse_spot, pond_event_name, spot_text};
                use crate::world::PondWorld;

                #[given("the options")]
                fn the_options(world: &mut PondWorld, step: &Step) {
                world.options = parse_options(step);
                }
                """

        Scenario: a name a step keeps goes in the world, and a new state takes its options from there, in typescript
            When I write the game's steps in typescript
            Then the written text should hold:
                """
                Given("a new pond with seed {int}", function (this: PondWorld, seed: number) {
                this.chance = getSeededChance(seed);
                this.luck = 7;
                this.state = newPond(this.options);
                });
                """

        Scenario: a name a step keeps goes in the world, and a new state takes its options from there, in rust
            When I write the game's steps in rust
            Then the written text should hold:
                """
                #[given(expr = "a new pond with seed {int}")]
                fn a_new_pond_with_seed_seed(world: &mut PondWorld, seed: u64) {
                world.chance = Some(SeededChance::new(seed));
                world.luck = Some(7);
                world.state = Some(PondState::new(world.options));
                }
                """

        Scenario: a text is read before the step runs, and a field is set, in typescript
            When I write the game's steps in typescript
            Then the written text should hold:
                """
                Given("the fish are at {string}", function (this: PondWorld, spotsText: string) {
                const spots = spotsText.split(" ").map(parseSpot);
                this.state = { ...this.game, fish: spots };
                });

                Given("the mood is {string}", function (this: PondWorld, moodText: string) {
                const mood = parseMood(moodText);
                this.state = { ...this.game, mood };
                });

                Given("{int} fish were fed", function (this: PondWorld, count: number) {
                this.state = { ...this.game, fed: count };
                });
                """

        Scenario: a text is read before the step runs, and a field is set in the type it is kept in, in rust
            When I write the game's steps in rust
            Then the written text should hold:
                """
                #[given(expr = "the fish are at {string}")]
                fn the_fish_are_at_spots(world: &mut PondWorld, spots_text: String) {
                let spots = spots_text.split(' ').map(parse_spot).collect::<Vec<_>>();
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                game.fish = spots.into_iter().collect();
                }

                #[given(expr = "the mood is {string}")]
                fn the_mood_is_mood(world: &mut PondWorld, mood_text: String) {
                let mood = parse_mood(&mood_text);
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                game.mood = mood;
                }

                #[given(expr = "{int} fish were fed")]
                fn count_fish_were_fed(world: &mut PondWorld, count: u32) {
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                game.fed = count;
                }
                """

        Scenario: a transition gives the world its state and events, once or for each item, in typescript
            When I write the game's steps in typescript
            Then the written text should hold:
                """
                When("I feed the fish at {string}", function (this: PondWorld, spotText: string) {
                const spot = parseSpot(spotText);
                const chance = this.known(this.chance, "chance");
                ({ state: this.state, events: this.events } = feed(this.game, spot, chance));
                });

                When("I feed {int} times at {string}", function (this: PondWorld, times: number, spotText: string) {
                const spot = parseSpot(spotText);
                const chance = this.known(this.chance, "chance");
                for (let turn = 0; turn < times; turn += 1) {
                ({ state: this.state, events: this.events } = feed(this.game, spot, chance));
                }
                });

                When("the pond calms after {string}", function (this: PondWorld, moodsText: string) {
                const moods = moodsText.split(",").map(parseMood);
                for (const mood of moods) {
                this.state = calmDown(this.game, mood);
                }
                });
                """

        Scenario: a transition changes the game it borrows and gives the world its events, in rust
            When I write the game's steps in rust
            Then the written text should hold:
                """
                #[when(expr = "I feed the fish at {string}")]
                fn i_feed_the_fish_at_spot(world: &mut PondWorld, spot_text: String) {
                let spot = parse_spot(&spot_text);
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                let chance = world.chance.as_mut().expect("no chance: add a step that sets it");
                world.events = game.feed(spot, chance);
                }

                #[when(expr = "I feed {int} times at {string}")]
                fn i_feed_times_times_at_spot(world: &mut PondWorld, times: usize, spot_text: String) {
                let spot = parse_spot(&spot_text);
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                let chance = world.chance.as_mut().expect("no chance: add a step that sets it");
                for _ in 0..times {
                world.events = game.feed(spot, chance);
                }
                }

                #[when(expr = "the pond calms after {string}")]
                fn the_pond_calms_after_moods(world: &mut PondWorld, moods_text: String) {
                let moods = moods_text.split(',').map(parse_mood).collect::<Vec<_>>();
                let game = world.state.as_mut().expect("no game: add a step that creates a new game");
                for mood in moods {
                game.calm_down(mood);
                }
                }
                """

        Scenario: what a step expects is compared as the scenario writes it, in typescript
            When I write the game's steps in typescript
            Then the written text should hold:
                """
                Then("the mood should be {string}", function (this: PondWorld, expected: string) {
                assert.equal(moodName(this.game.mood), expected);
                });

                Then("the fish should be at {string}", function (this: PondWorld, spots: string) {
                assert.equal(this.game.fish.map(spotText).join(" "), spots);
                });

                Then("the events should include {string}", function (this: PondWorld, expected: string) {
                const events = this.events;
                assert.ok(events.some((each) => pondEventName(each) === expected));
                });

                Then("the events should not include {string}", function (this: PondWorld, expected: string) {
                const events = this.events;
                assert.ok(!events.some((each) => pondEventName(each) === expected));
                });

                Then("the pond should be crowded", function (this: PondWorld) {
                assert.ok(isCrowded(this.game));
                });

                Then("the pond should not be fed", function (this: PondWorld) {
                assert.ok(this.game.fed !== this.game.options.size);
                });

                Then("the pond should be lucky", function (this: PondWorld) {
                const luck = this.known(this.luck, "luck");
                assert.equal(this.game.fish.length, luck);
                });

                Then("the size should be {int}", function (this: PondWorld, expected: number) {
                assert.equal(this.game.options.size, expected);
                });
                """

        Scenario: what a step expects is compared as the scenario writes it, in rust
            When I write the game's steps in rust
            Then the written text should hold:
                """
                #[then(expr = "the mood should be {string}")]
                fn the_mood_should_be_expected(world: &mut PondWorld, expected: String) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert_eq!(mood_name(game.mood), expected);
                }

                #[then(expr = "the fish should be at {string}")]
                fn the_fish_should_be_at_spots(world: &mut PondWorld, spots: String) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert_eq!(game.fish.iter().copied().map(spot_text).collect::<Vec<_>>().join(" "), spots);
                }

                #[then(expr = "the events should include {string}")]
                fn the_events_should_include_expected(world: &mut PondWorld, expected: String) {
                let events = &world.events;
                assert!(events.iter().copied().any(|each| pond_event_name(each) == expected));
                }

                #[then(expr = "the events should not include {string}")]
                fn the_events_should_not_include_expected(world: &mut PondWorld, expected: String) {
                let events = &world.events;
                assert!(!events.iter().copied().any(|each| pond_event_name(each) == expected));
                }

                #[then("the pond should be crowded")]
                fn the_pond_should_be_crowded(world: &mut PondWorld) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert!(game.is_crowded());
                }

                #[then("the pond should not be fed")]
                fn the_pond_should_not_be_fed(world: &mut PondWorld) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert_ne!(game.fed, game.options.size);
                }

                #[then("the pond should be lucky")]
                fn the_pond_should_be_lucky(world: &mut PondWorld) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                let luck = world.luck.as_ref().expect("no luck: add a step that sets it");
                assert_eq!(game.fish.len(), *luck);
                }

                #[then(expr = "the size should be {int}")]
                fn the_size_should_be_expected(world: &mut PondWorld, expected: u32) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert_eq!(game.options.size, expected);
                }
                """

        Scenario: the parsing module holds the readers and writers the steps name, in typescript
            When I write the game's parsing in typescript
            Then the written text should be:
                """
                import type { DataTable } from "@cucumber/cucumber";
                import { getRequiredItems } from "hyway/core";
                import { DEFAULT_OPTIONS } from "../src/index.ts";
                import type { Mood, Options, PondEvent, Spot } from "../src/index.ts";

                const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
                size: (value) => ({ size: Number(value) }),
                deep: (value) => ({ deep: value === "true" }),
                };

                /** Reads a two-column table of option names and values; the rest keep their defaults. */
                export function parseOptions(table: DataTable): Options {
                return table.raw().reduce<Options>((options, row) => {
                const [name, value] = getRequiredItems(row, 0, 2);
                const read = OPTION_READERS[name];
                if (read === undefined) throw new Error(`unknown option "${name}"`);
                return { ...options, ...read(value) };
                }, DEFAULT_OPTIONS);
                }

                const MOOD_WORDS: Partial<Record<string, Mood>> = { calm: "calm", wild: "wild" };

                /** Reads a mood as a scenario writes it. */
                export function parseMood(text: string): Mood {
                const word = MOOD_WORDS[text];
                if (word === undefined) throw new Error(`unknown mood "${text}"`);
                return word;
                }

                const MOOD_NAMES: Record<Mood, string> = { calm: "calm", wild: "wild" };

                /** Writes a mood as a scenario writes it. */
                export function moodName(mood: Mood): string {
                return MOOD_NAMES[mood];
                }

                const POND_EVENT_NAMES: Record<PondEvent["type"], string> = { feed: "feed", drain: "drain" };

                /** Writes a pond event as a scenario writes it. */
                export function pondEventName(pondEvent: PondEvent): string {
                return POND_EVENT_NAMES[pondEvent.type];
                }

                /** Reads a spot written as "x:y". */
                export function parseSpot(text: string): Spot {
                const [x, y] = getRequiredItems(text.split(":").map(Number), 0, 2);
                return { x, y };
                }

                /** Writes a spot as "x:y". */
                export function spotText(spot: Spot): string {
                return `${spot.x}:${spot.y}`;
                }

                """

        Scenario: the parsing module holds the readers and writers the steps name, in rust
            When I write the game's parsing in rust
            Then the written text should be:
                """
                use cucumber::gherkin::Step;
                use game_pond::{Mood, Options, PondEvent, Spot};

                /// Reads a two-column table of option names and values; the rest keep their defaults.
                pub fn parse_options(step: &Step) -> Options {
                let mut options = Options::default();
                for row in &step.table.as_ref().expect("the step has a table").rows {
                read_option(&mut options, &row[0], &row[1]);
                }
                options
                }

                fn read_option(options: &mut Options, name: &str, value: &str) {
                match name {
                "size" => options.size = value.parse().expect("size"),
                "deep" => options.deep = value == "true",
                other => panic!("unknown option {other:?}"),
                }
                }

                /// Reads a mood as a scenario writes it.
                pub fn parse_mood(text: &str) -> Mood {
                match text {
                "calm" => Mood::Calm,
                "wild" => Mood::Stormy,
                other => panic!("unknown mood {other:?}"),
                }
                }

                /// Writes a mood as a scenario writes it.
                pub fn mood_name(mood: Mood) -> &'static str {
                match mood {
                Mood::Calm => "calm",
                Mood::Stormy => "wild",
                }
                }

                /// Writes a pond event as a scenario writes it.
                pub fn pond_event_name(pond_event: PondEvent) -> &'static str {
                match pond_event {
                PondEvent::Feed { .. } => "feed",
                PondEvent::Drain => "drain",
                }
                }

                /// Reads a spot written as "x:y".
                pub fn parse_spot(text: &str) -> Spot {
                let mut parts = text.split(':');
                Spot {
                x: parts.next().expect("x").parse().expect("x"),
                y: parts.next().expect("y").parse().expect("y"),
                }
                }

                /// Writes a spot as "x:y".
                pub fn spot_text(spot: Spot) -> String {
                format!("{}:{}", spot.x, spot.y)
                }

                """

        Scenario: the world holds the options, the game, the events and what the steps keep, in typescript
            When I write the game's world in typescript
            Then the written text should be:
                """
                import { setWorldConstructor, World } from "@cucumber/cucumber";
                import { DEFAULT_OPTIONS } from "../src/index.ts";
                import type { Chance, Options, PondEvent, PondState } from "../src/index.ts";

                /** Scenario state for the Pond steps: what one step leaves for the next. */
                export class PondWorld extends World {
                options: Options = DEFAULT_OPTIONS;
                state: PondState | null = null;
                events: PondEvent[] = [];
                chance: Chance | null = null;
                luck: number | null = null;

                /** The game under test. */
                get game(): PondState {
                return this.known(this.state, "game");
                }

                /** A value an earlier step put in the world; an error when none did. */
                known<Value>(value: Value | null, name: string): Value {
                if (value === null) throw new Error(`no ${name}: add a step that sets it`);
                return value;
                }
                }

                setWorldConstructor(PondWorld);

                """

        Scenario: the world keeps a value of a trait as the export that made it, in rust
            When I write the game's world in rust
            Then the written text should be:
                """
                use cucumber::World;
                use game_pond::{Options, PondEvent, PondState};
                use pond_core::luck::SeededChance;

                /// Scenario state for the Pond steps: what one step leaves for the next.
                #[derive(Debug, Default, World)]
                pub struct PondWorld {
                pub options: Options,
                pub state: Option<PondState>,
                pub events: Vec<PondEvent>,
                pub chance: Option<SeededChance>,
                pub luck: Option<usize>,
                }

                """

    Rule: A step that cannot be written fails by name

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

        Scenario Outline: <part> in <language>: <case>
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    label: { type: <option>, default: 1 }

                ## sign state ($)

                    options
                    count: count
                    notes: list of count
                    place: spot or nothing

                ## Steps

                    Given the sign <sentence>
                        <line>
                """
            Then writing the game's <part> in <language> should fail with '<message>'

            Examples:
                | part    | language   | case                              | option | sentence        | line                                    | message                                                                   |
                | steps   | typescript | a step bound by hand              | count  | glows           | native                                  | hyway cannot write the step line "native" yet                              |
                | steps   | rust       | a step bound by hand              | count  | glows           | native                                  | hyway cannot write the step line "native" yet                              |
                | steps   | typescript | a line the reader does not know   | count  | glows           | turn it around                          | hyway cannot write the step line "turn it around" yet                      |
                | steps   | rust       | a line the reader does not know   | count  | glows           | turn it around                          | hyway cannot write the step line "turn it around" yet                      |
                | steps   | typescript | a change with a guard             | count  | glows           | set count to 1 when count is 0          | hyway cannot write the step line "set count to 1 when count is 0" yet      |
                | steps   | rust       | a change with a guard             | count  | glows           | set count to 1 when count is 0          | hyway cannot write the step line "set count to 1 when count is 0" yet      |
                | steps   | typescript | a sentence that is not a step's   | count  | glows           | give count                              | hyway cannot write the step line "give count" yet                          |
                | steps   | rust       | a sentence that is not a step's   | count  | glows           | give count                              | hyway cannot write the step line "give count" yet                          |
                | steps   | typescript | a placeholder no line gives a type | count | shows _text_    | set count to 1                          | hyway cannot find the type of "text" in the step "the sign shows _text_"   |
                | steps   | rust       | a placeholder no line gives a type | count | shows _text_    | set count to 1                          | hyway cannot find the type of "text" in the step "the sign shows _text_"   |
                | steps   | typescript | a value no scenario can write     | count  | shows _written_ | expect place is written                 | hyway cannot write "spot or nothing" as a scenario writes it yet           |
                | steps   | rust       | a value no scenario can write     | count  | shows _written_ | expect place is written                 | hyway cannot write "spot or nothing" as a scenario writes it yet           |
                | steps   | typescript | an item the game does not have    | count  | glows           | do vanish                               | hyway cannot find an item called "vanish"                                  |
                | steps   | rust       | an item the game does not have    | count  | glows           | do vanish                               | hyway cannot find an item called "vanish"                                  |
                | steps   | typescript | a field the state does not have   | count  | glows           | set size to 1                           | hyway cannot find the field "size" of the state                            |
                | steps   | rust       | a field the state does not have   | count  | glows           | set size to 1                           | hyway cannot find the field "size" of the state                            |
                | parsing | typescript | an option that is a text          | text   | glows           | fill options from the table             | hyway cannot read the option "label" from a table yet                      |
                | parsing | rust       | an option that is a text          | text   | glows           | fill options from the table             | hyway cannot read the option "label" from a table yet                      |
                | parsing | typescript | a pattern of one field            | count  | is at _spot_    | where _spot_ is *spot* written "x"      | hyway cannot read values written "x" yet                                   |
                | parsing | rust       | a pattern of one field            | count  | is at _spot_    | where _spot_ is *spot* written "x"      | hyway cannot read values written "x" yet                                   |

        Scenario Outline: A table that is not rows of a choice's words or of numbers in <language>
            Given the hyway game:
                """
                # Sign

                ## options (*)

                    size: { type: count, default: 1 }

                ## sign state ($)

                    options
                    count: count

                ## Steps

                    Given the sign shows:
                        where _row_ is list of *count* from the table
                        set count to length of row
                """
            Then writing the game's steps in <language> should fail with 'hyway cannot read a table as "list of count" yet, only as a list of lists of a choice or of counts, or as a list of a shape'

            Examples:
                | language   |
                | typescript |
                | rust       |

    Rule: A step reads a table of shapes and lists of numbers, and makes a kept value from itself

        Background:
            Given the hyway game:
                """
                # Orchard

                ## options (*)

                    rows: { type: count, default: 1 }

                ## sort (|)

                    apple: Red.
                    pear: Green.

                ## fruit (@)

                    marks: list of number
                    sort
                    age: { type: count, about: "In days." }

                ## orchard state ($)

                    options
                    fruits: list of fruit
                    sizes: list of count

                ## Steps

                    Given the fruits
                        where _rows_ is list of *fruit* from the table
                        let _known fruits_ be rows
                    Given only the _sort_ stays
                        let _known fruits_ be picked of known fruits, sort
                    Given the known fruits are planted
                        set fruits to known fruits
                    Given a fruit with _marks_
                        let _found_ be a fruit with marks, sort -> pear, age -> 1
                    Given sizes of _sizes_
                        set sizes to sizes
                    Then the fruits should be the known ones
                        expect fruits is known fruits
                    Then the sizes should be _expected_
                        expect sizes is expected
                    Then there should be _count_ of _sort_
                        expect count of sort is count
                    Then the sizes should not be those of _other_ rows
                        expect rows is not other
                """
            And the hyway topic:
                """
                # Orchard picking

                ## picked (%)

                    Where _fruits_ is list of *fruit*
                    And _wanted_ is *sort*
                    Providing list of *fruit*
                    Then give those _fruit_ in fruits where sort of fruit is wanted

                ## count (%)

                    Where _wanted_ is *sort*
                    Providing *count*
                    Then give length of picked of fruits, wanted
                """

        Scenario Outline: <part> in <language>: <case>
            When I write the game's <part> in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | part    | language   | case                                   | text                                                                             |
                | steps   | typescript | a table of shapes                      | const rows = parseFruitTable(table);\nthis.knownFruits = rows;                   |
                | steps   | rust       | a table of shapes                      | let rows = parse_fruit_table(step);\nworld.known_fruits = Some(rows);            |
                | world   | typescript | a kept value from a table              | knownFruits: Fruit[] \| null = null;                                             |
                | world   | rust       | a kept value from a table              | pub known_fruits: Option<Vec<Fruit>>,                                            |
                | steps   | typescript | a kept value made from itself          | const knownFruits = this.known(this.knownFruits, "known fruits");\nthis.knownFruits = getPicked(knownFruits, sort); |
                | steps   | rust       | a kept value made from itself          | world.known_fruits = Some(OrchardState::picked(known_fruits, sort));             |
                | steps   | rust       | a kept value kept by the game too      | game.fruits = known_fruits.to_vec();                                             |
                | steps   | rust       | a kept value compared                  | assert_eq!(game.fruits, *known_fruits);                                          |
                | steps   | typescript | a list of numbers read                 | const marks = marksText.split(",").map(Number);                                  |
                | steps   | rust       | a list of numbers read                 | let marks = marks_text.split(',').map(parse_number).collect::<Vec<_>>();         |
                | steps   | typescript | a list of numbers compared             | assert.equal(this.game.sizes.map(String).join(","), expected);                   |
                | steps   | rust       | a list of numbers compared             | game.sizes.iter().copied().map(count_text).collect::<Vec<_>>().join(",")         |
                | steps   | typescript | a placeholder handed to a call         | assert.equal(getCount(this.game, sort), count);                                  |
                | steps   | rust       | a placeholder handed to a call         | assert_eq!(game.count(sort), count);                                             |
                | steps   | rust       | two values that differ                 | assert_ne!(game.options.rows, other);                                            |
                | parsing | typescript | a row under the names of its fields    | const read = (name: string): string => getRequiredItem(row, names.indexOf(name)); |
                | parsing | typescript | each field read as its type            | marks: read("marks").split(",").map(Number),\nsort: parseSort(read("sort")),\nage: Number(read("age")), |
                | parsing | typescript | what the module calls                  | import { getRequiredItem } from "hyway/core";                                    |
                | parsing | rust       | a row under the names of its fields    | let place = names.iter().position(\|each\| each == name);                        |
                | parsing | rust       | each field read as its type            | sort: parse_sort(&read("sort")),\nage: parse_count(&read("age")),                |
                | parsing | rust       | a number read                          | pub fn parse_number(text: &str) -> f64 {\ntext.trim().parse().expect("a number") |
                | parsing | rust       | a number written                       | pub fn count_text(count: usize) -> String {\ncount.to_string()                   |

    Rule: A step reads a board of numbers and holds a number between two others

        Background:
            Given the hyway game:
                """
                # 99 boards

                ## options (*)

                    size: { type: count, default: 1 }
                    most boards on a stack: { type: count, default: 9 }

                ## board state ($)

                    options
                    rows: list of list of count

                ## Steps

                    Given the options
                        fill options from the table
                    Given the board
                        where _board_ is list of list of *count* from the table
                        set rows to board
                    Given the board _board_
                        set rows to board
                    When I add _count_ and one more
                        do add with count + 1
                    When I add what is left
                        let _left_ be left of options
                        expect left is not nothing
                        do add with left
                    Then there should be between _least_ and _most_ rows
                        expect length of rows >= least and length of rows <= most
                    Then board _board_ should be full
                        where _board_ is *count*
                        let _place_ be board - 1
                        expect full of place
                    Then board _board_ should be fuller than _other_
                        expect fuller of board - 1, other - 1
                """
            And the hyway topic:
                """
                # 99 boards adding

                ## add (#)

                    Where _count_
                    Then add no counts to rows

                ## left (%)

                    Where _options_
                    Providing *count* or nothing
                    Then give size of options

                ## full (?)

                    Where _place_ is *count*
                    Then give place > 0

                ## fuller (?)

                    Where _place_ is *count*
                    And _other_ is *count*
                    Then give place > other
                """

        Scenario Outline: <part> in <language>
            When I write the game's <part> in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | part    | language   | text                                                                                                 |
                | steps   | typescript | function (this: Game99BoardsWorld, table: DataTable) {\nconst board = parseCountTable(table);         |
                | steps   | rust       | fn the_board(world: &mut Game99BoardsWorld, step: &Step) {                                           |
                | steps   | rust       | let board = parse_count_table(step);                                                                 |
                | steps   | typescript | assert.ok(this.game.rows.length >= least && this.game.rows.length <= most);                          |
                | steps   | rust       | assert!((least..=most).contains(&game.rows.len()));                                                  |
                | parsing | typescript | return table.raw().map((row) => row.map((text) => (text === "." ? 0 : Number(text))));                |
                | parsing | rust       | pub fn parse_count_table(step: &Step) -> Vec<Vec<usize>> {                                           |
                | parsing | rust       | { options.most_boards_on_a_stack = value.parse().expect("most boards on a stack"); }                 |
                | steps   | typescript | const board = parseCountRows(boardText);                                                             |
                | steps   | rust       | let board = parse_count_rows(&board_text);                                                           |
                | parsing | typescript | export function parseCountRows(text: string): number[][] {                                           |
                | parsing | rust       | pub fn parse_count_rows(text: &str) -> Vec<Vec<usize>> {                                             |
                | steps   | typescript | this.state = add(this.game, count + 1);                                                              |
                | steps   | rust       | game.add(count + 1);                                                                                 |
                | steps   | typescript | const options = this.options;\nconst left = getLeft(options);\nassert.ok(left !== null);             |
                | steps   | rust       | let left = BoardState::left(options);\nlet left = left.expect("left is nothing");\ngame.add(left);   |
                | steps   | typescript | const place = board - 1;\nassert.ok(isFull(place));                                                  |
                | steps   | rust       | let place = board - 1;\nassert!(BoardState::is_full(place));                                         |
                | steps   | typescript | assert.ok(isFuller(board - 1, other - 1));                                                           |
                | steps   | rust       | assert!(BoardState::is_fuller(board - 1, other - 1));                                                |

    Rule: A game that reports nothing, keeps nothing and reads nothing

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
                # Sign

                ## options (*)

                    label: { type: text, default: 1 }

                ## sign state ($)

                    options
                    count: count
                    notes: list of count
                    place: spot or nothing

                ## Steps

                    Then the sign should be placed
                        expect place is not nothing
                        expect not notes has count
                """

        Scenario: its world is its options and its game, in typescript
            When I write the game's world in typescript
            Then the written text should hold:
                """
                import type { Options, SignState } from "../src/index.ts";

                /** Scenario state for the Sign steps: what one step leaves for the next. */
                export class SignWorld extends World {
                options: Options = DEFAULT_OPTIONS;
                state: SignState | null = null;

                /** The game under test. */
                """

        Scenario: its world is its options and its game, in rust
            When I write the game's world in rust
            Then the written text should be:
                """
                use cucumber::World;
                use game_sign::{Options, SignState};

                /// Scenario state for the Sign steps: what one step leaves for the next.
                #[derive(Debug, Default, World)]
                pub struct SignWorld {
                pub options: Options,
                pub state: Option<SignState>,
                }

                """

        Scenario Outline: its parsing module is empty in <language>
            When I write the game's parsing in <language>
            Then the written text should be:
                """

                """

            Examples:
                | language   |
                | typescript |
                | rust       |

        Scenario: a value that must be there is read as one from then on, in typescript
            When I write the game's steps in typescript
            Then the written text should be:
                """
                import assert from "node:assert/strict";
                import { Then } from "@cucumber/cucumber";
                import type { SignWorld } from "./world.ts";

                Then("the sign should be placed", function (this: SignWorld) {
                const place = this.game.place;
                assert.ok(place !== null);
                assert.ok(!this.game.notes.includes(this.game.count));
                });

                """

        Scenario: a value that must be there is read as one from then on, in rust
            When I write the game's steps in rust
            Then the written text should be:
                """
                use cucumber::then;

                use crate::world::SignWorld;

                #[then("the sign should be placed")]
                fn the_sign_should_be_placed(world: &mut SignWorld) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                let place = game.place.expect("place is nothing");
                assert!(!game.notes.contains(&game.count));
                }

                """

    Rule: A step that reads the game's constants and goes through a list of its state

        Background:
            Given the hyway game:
                """
                # Sky

                ## sky width = 90.0

                How wide the sky is.

                ## kite (@)

                    at: number
                    colors: list of count

                ## options (*)

                    breeze: { type: number, default: 2.0 }

                ## sky state ($)

                    options
                    kites: list of kite
                    heights: list of count

                ## Steps

                    Then every kite should be in the sky
                        each _kite_ in kites
                            expect at of kite < sky width
                        each _height_ in heights
                            expect height > 3
                    Then the breeze should be about _expected_
                        expect breeze is about expected
                """

        Scenario: a constant comes from the game, in typescript
            When I write the game's steps in typescript
            Then the written text should be:
                """
                import assert from "node:assert/strict";
                import { Then } from "@cucumber/cucumber";
                import { SKY_WIDTH } from "../src/index.ts";
                import type { SkyWorld } from "./world.ts";

                Then("every kite should be in the sky", function (this: SkyWorld) {
                for (const kite of this.game.kites) {
                assert.ok(kite.at < SKY_WIDTH);
                }
                for (const height of this.game.heights) {
                assert.ok(height > 3);
                }
                });

                Then("the breeze should be about {float}", function (this: SkyWorld, expected: number) {
                assert.ok(Math.abs(this.game.options.breeze - expected) < 0.001);
                });

                """

        Scenario: a constant comes from the game and its lists stay where they are, in rust
            When I write the game's steps in rust
            Then the written text should be:
                """
                use cucumber::then;
                use game_sky::SKY_WIDTH;

                use crate::world::SkyWorld;

                #[then("every kite should be in the sky")]
                fn every_kite_should_be_in_the_sky(world: &mut SkyWorld) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                for kite in &game.kites {
                assert!(kite.at < SKY_WIDTH);
                }
                for &height in &game.heights {
                assert!(height > 3);
                }
                }

                #[then(expr = "the breeze should be about {float}")]
                fn the_breeze_should_be_about_expected(world: &mut SkyWorld, expected: f64) {
                let game = world.state.as_ref().expect("no game: add a step that creates a new game");
                assert!((game.options.breeze - expected).abs() < 0.001);
                }

                """
