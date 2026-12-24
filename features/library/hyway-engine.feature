@typescript
Feature: The hyway language's engine

    Rule: A game's hyway files write the adapters its game already has

        Scenario Outline: snake's <part> in <language> is written from its hyway files, whatever its layout
            Given the hyway game "games/snake/hyway/game.hyway" with every topic under "games/snake/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the game's <part> in <language>
            Then the file "<file>" should be the written text, whatever its layout

            Examples:
                | part      | language   | file                                  |
                | interface | typescript | games/snake/ui/engine.ts              |
                | engine    | typescript | games/snake/ui/engine-typescript.ts   |
                | engine   | rust       | games/snake/ui/engine-rust.ts         |
                | bindings | rust       | games/snake/rust/src/wasm.rs          |

    Rule: A game that draws nothing, sets every option and shows one shape

        Background:
            Given the hyway wrapping:
                """
                # spot (@)

                    x: { type: number, rust: f64 }
                    y: { type: number, rust: f64 }

                    Wraps
                        In typescript, GridSpot from pond/core
                        In rust, GridSpot from pond_core::spots
                """
            And the hyway game:
                """
                # Lamp

                A lamp on a desk.

                ## options (*)

                    level: { type: count, default: 2, rust: u8 }
                    lit: { type: yes or no, default: no }

                ## mode (|)

                    warm: Soft light.
                    cold:
                        about: Hard light.
                        rust: Icy

                ## lamp state ($)

                    options
                    mode
                    place:
                        type: spot
                        about: Where it stands.
                    glow: { type: count, rust: u8 }

                ## brightness (%)

                    Providing *count*
                        In rust, written as u8
                    Then give glow

                ## new lamp (#)

                    Where _options_
                    Then set mode to warm
                    set place to a spot with x -> 0, y -> 0
                    set glow to level

                ## set mode (#)

                Switches the light.

                    Where _next_ is *mode*
                    Then set mode to next

                ## Layout

                    rust:
                        names:
                            new lamp: new

                ## Engine

                    options: level, lit
                    shows:
                        lit
                        mode
                        place
                        brightness
                    does:
                        set mode
                        restart: new lamp
                """

        Scenario: what the engines share is the snapshot and the engine, in the game's own types
            When I write the game's interface in typescript
            Then the written text should hold:
                """
                import type { Mode, Spot } from "../typescript/src/index.ts";

                /** What a renderer reads from a game, whichever language runs it. */
                export interface Snapshot {
                lit: boolean;
                mode: Mode;
                /** Where it stands. */
                place: Spot;
                brightness: number;
                }

                /** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
                export interface Engine {
                snapshot(): Snapshot;
                /** Switches the light. */
                setMode(next: Mode): void;
                restart(): void;
                }
                """

        Scenario: the engine over the typescript game keeps the latest state
            When I write the game's engine in typescript
            Then the written text should hold:
                """
                import { getBrightness, newLamp, setMode } from "../typescript/src/index.ts";
                import type { LampState, Options } from "../typescript/src/index.ts";
                import type { Engine, Snapshot } from "./engine.ts";

                /** The TypeScript game as an engine: it starts from `options`. */
                export function createTypeScriptEngine(options: Options): Engine {
                let state: LampState = newLamp(options);
                return {
                snapshot: (): Snapshot => ({
                lit: state.options.lit,
                mode: state.mode,
                place: state.place,
                brightness: getBrightness(state),
                }),
                setMode(next) {
                state = setMode(state, next);
                },
                restart() {
                state = newLamp(options);
                },
                };
                }
                """

        Scenario: the engine over the rust game turns flat values back into the game's own
            When I write the game's engine in rust
            Then the written text should hold:
                """
                import { getRequiredItem, getRequiredItems } from "hyway/core";
                import type { Mode, Spot } from "../typescript/src/index.ts";
                import type { Engine, Snapshot } from "./engine.ts";

                /** The spots a flat `[x, y, ...]` array holds. */
                const getSpotList = (flat: Float64Array): Spot[] =>
                Array.from({ length: flat.length / 2 }, (_, index) => {
                const [x, y] = getRequiredItems(flat, index * 2, 2);
                return { x, y };
                });

                /** Shape of the wasm-bindgen `LampGame` class (see `rust/src/wasm.rs`). */
                export interface RustGame {
                lit(): boolean;
                mode(): string;
                place(): Float64Array;
                brightness(): number;
                set_mode(next: string): void;
                restart(): void;
                }

                /** The Rust game as an engine: its flat values turned back into the game's own. */
                export function createRustEngine(game: RustGame): Engine {
                return {
                snapshot: (): Snapshot => ({
                lit: game.lit(),
                mode: game.mode() as Mode,
                place: getRequiredItem(getSpotList(game.place()), 0),
                brightness: game.brightness(),
                }),
                setMode: (next) => {
                game.set_mode(next);
                },
                restart: () => {
                game.restart();
                },
                };
                }
                """

        Scenario: the bindings hold the game and give flat values
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                //! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
                //! typed arrays and strings instead of nested structs.
                #![expect(
                clippy::fn_params_excessive_bools,
                reason = "wasm-bindgen exports take flat values, not an options struct"
                )]

                use wasm_bindgen::prelude::*;

                use crate::{LampState, Mode, Options};

                fn parse_mode(name: &str) -> Option<Mode> {
                match name {
                "warm" => Some(Mode::Warm),
                "cold" => Some(Mode::Icy),
                _ => None,
                }
                }

                #[wasm_bindgen(js_name = LampGame)]
                pub struct Game {
                state: LampState,
                options: Options,
                }

                #[wasm_bindgen(js_class = LampGame)]
                impl Game {
                #[wasm_bindgen(constructor)]
                #[must_use]
                pub fn new(level: u8, lit: bool) -> Game {
                let options = Options { level, lit };
                let state = LampState::new(options);
                Game { state, options }
                }

                #[must_use]
                pub fn lit(&self) -> bool {
                self.options.lit
                }

                /// `"warm"` or `"cold"`.
                #[must_use]
                pub fn mode(&self) -> String {
                match self.state.mode {
                Mode::Warm => "warm",
                Mode::Icy => "cold",
                }
                .to_string()
                }

                /// `[x, y]`. Where it stands.
                #[must_use]
                pub fn place(&self) -> Vec<f64> {
                vec![self.state.place.x, self.state.place.y]
                }

                #[must_use]
                pub fn brightness(&self) -> u8 {
                self.state.brightness()
                }

                /// Switches the light.
                pub fn set_mode(&mut self, next: &str) {
                if let Some(read) = parse_mode(next) {
                self.state.set_mode(read);
                }
                }

                pub fn restart(&mut self) {
                self.state = LampState::new(self.options);
                }
                }
                """

    Rule: An engine that cannot be written fails by name

        Background:
            Given the hyway wrapping:
                """
                # mark (@)

                    x: integer
                    y: integer

                    Wraps
                        In typescript, GridMark from pond/core
                        In rust, GridMark from pond_core::marks
                """

        Scenario Outline: <part> in <language>: <case>
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    level: { type: count, default: 2 }

                ## mode (|)

                    warm: Soft light.
                    cold: Hard light.

                ## lamp state ($)

                    options
                    mode
                    notes: list of count
                    sign: mark

                ## brightness (%)

                    Providing *count*
                    Then give level

                ## new lamp (#)

                    Where _options_
                    Then set mode to warm

                ## dim (#)

                    Where _amount_ is *count*
                    Then set mode to cold

                ## blend (#)

                    Where _first_ is *mode*
                    And _second_ is *mode*
                    Then set mode to second

                ## flicker (#)

                    Then set mode to cold

                ## Engine

                    options: <options>
                    random: <random>
                    shows:
                        <shows>
                    does:
                        <does>
                        <start>
                """
            Then writing the game's <part> in <language> should fail with '<message>'

            Examples:
                | part     | language   | case                             | options | random | shows        | does   | start             | message                                                                |
                | engine   | typescript | nothing to show by that name     | level   |        | glow worm    | flicker | restart: new lamp | hyway cannot find "glow worm" for the engine to show                   |
                | bindings | rust       | nothing to show by that name     | level   |        | glow worm    | flicker | restart: new lamp | hyway cannot find "glow worm" for the engine to show                   |
                | engine   | rust       | a value no flat API carries      | level   |        | notes        | flicker | restart: new lamp | hyway cannot show "notes", a list of count, through an engine yet      |
                | bindings | rust       | a value no flat API carries      | level   |        | notes        | flicker | restart: new lamp | hyway cannot show "notes", a list of count, through an engine yet      |
                | engine   | typescript | an item the game does not have   | level   |        | mode         | vanish | restart: new lamp | hyway cannot find an item called "vanish"                              |
                | engine   | typescript | an item that is not a transition | level   |        | mode         | glow: brightness | restart: new lamp | hyway cannot do "brightness" through an engine: it is not a transition |
                | engine   | typescript | an input that is not a choice    | level   |        | mode         | dim    | restart: new lamp | hyway cannot give "amount" to "dim" through an engine yet              |
                | bindings | rust       | a second choice                  | level   |        | mode         | blend  | restart: new lamp | hyway cannot give "second" to "blend" through an engine yet            |
                | engine   | typescript | nothing that starts a new game   | level   |        | mode         | flicker | again: flicker   | hyway cannot find what starts a new game among what the engine does    |
                | engine   | rust       | an option the game does not have | size    |        | mode         | new lamp | restart: new lamp | hyway cannot find the option "size"                                  |
                | bindings | rust       | a random the game does not have  | level   | dice   | mode         | new lamp | restart: new lamp | hyway cannot find an item called "dice"                              |
                | engine   | rust       | a shape of numbers with no array | level   |        | sign         | new lamp | restart: new lamp | hyway cannot find a typed array of i64 for "sign"                    |

        Scenario Outline: <part> in <language>: a game with no engine
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    level: { type: count, default: 2 }

                ## lamp state ($)

                    options
                    glow: count
                """
            Then writing the game's <part> in <language> should fail with "hyway cannot find the game's engine"

            Examples:
                | part     | language   |
                | engine   | typescript |
                | engine   | rust       |
                | bindings | rust       |
