@typescript @rust
Feature: The hyway language's engine

    Rule: A game's hyway files write the adapters its game already has

        Scenario Outline: <game>'s <part> in <language> is written from its hyway files, whatever its layout
            Given the hyway game "games/<game>/hyway/game.hyway" with every topic under "games/<game>/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the game's <part> in <language>
            Then the file "games/<game>/<file>" should be the written text, whatever its layout

            Examples:
                | game      | part      | language   | file                    |
                | snake     | interface | typescript | ui/engine.ts            |
                | snake     | engine    | typescript | ui/engine-typescript.ts |
                | snake     | engine    | rust       | ui/engine-rust.ts       |
                | snake     | bindings  | rust       | rust/src/wasm.rs        |
                | ice-slide | interface | typescript | ui/engine.ts            |
                | ice-slide | engine    | typescript | ui/engine-typescript.ts |
                | ice-slide | engine    | rust       | ui/engine-rust.ts       |
                | ice-slide | bindings  | rust       | rust/src/wasm.rs        |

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

                ## new lamp (+)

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
                import { getRequiredItem } from "hyway/core";
                import type { Mode, Spot } from "../typescript/src/index.ts";
                import type { Engine, Snapshot } from "./engine.ts";

                /** Gives a flat array's numbers one after another. */
                type Next = () => number;

                const MODE_WORDS: readonly Mode[] = ["warm", "cold"];

                const getSpot = (next: Next): Spot => ({ x: next(), y: next() });

                /** The value `read` makes of a flat array's numbers. */
                const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
                let index = 0;
                return read(() => {
                index += 1;
                return getRequiredItem(flat, index - 1);
                });
                };

                /** Shape of the wasm-bindgen `LampGame` class (see `rust/src/wasm.rs`). */
                export interface RustGame {
                snapshot(): Float64Array;
                set_mode(next: string): void;
                restart(): void;
                }

                /** The Rust game as an engine: its flat values turned back into the game's own. */
                export function createRustEngine(game: RustGame): Engine {
                return {
                snapshot: (): Snapshot =>
                getFlatValue(game.snapshot(), (next) => ({
                lit: next() === 1,
                mode: getRequiredItem(MODE_WORDS, next()),
                place: getSpot(next),
                brightness: next(),
                })),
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

                use crate::{LampState, Mode, Options, Spot};

                fn parse_mode(name: &str) -> Option<Mode> {
                match name {
                "warm" => Some(Mode::Warm),
                "cold" => Some(Mode::Icy),
                _ => None,
                }
                }

                fn mode_place(each: Mode) -> f64 {
                match each {
                Mode::Warm => 0.0,
                Mode::Icy => 1.0,
                }
                }

                fn push_spot(flat: &mut Vec<f64>, each: Spot) {
                flat.push(each.x);
                flat.push(each.y);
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

                /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
                /// among its words, and what may be nothing after a 1 or as a 0. In order:
                /// `lit`, `mode`, `place`, `brightness`.
                #[must_use]
                pub fn snapshot(&self) -> Vec<f64> {
                let mut numbers = Vec::new();
                let flat = &mut numbers;
                flat.push(f64::from(u8::from(self.options.lit)));
                flat.push(mode_place(self.state.mode));
                push_spot(flat, self.state.place);
                flat.push(f64::from(self.state.brightness()));
                numbers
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

    Rule: An engine that reports events hands them to the renderer

        Background:
            Given the hyway wrapping:
                """
                # spot (@)

                    x: { type: integer, rust: i32 }
                    y: { type: integer, rust: i32 }

                    Wraps
                        In typescript, GridSpot from pond/core
                        In rust, GridSpot from pond_core::spots
                """
            And the hyway wrapping:
                """
                # knot (@)

                    at: spot
                    wind: wind
                    before: spot or nothing

                    Wraps
                        In typescript, Knot from pond/core
                        In rust, Knot from pond_core::knots
                """
            And the hyway game:
                """
                # Kite

                A kite in the wind.

                ## options (*)

                    length: { type: count, default: 9, rust: u32 }

                ## wind (|)

                    soft breeze: It drifts.
                    gale: It pulls.

                ## kite event (!)

                    turn:
                        wind: wind
                        to: spot or nothing
                    tangle:
                        knots: list of knot
                        loose: yes or no
                        length: count
                        height: integer
                        strain: number
                    land: {}
                    climb:
                        height: integer
                        loose: yes or no

                ## kite state ($)

                    options
                    wind
                    slack: count

                ## new kite (+)

                    Where _options_
                    Then set wind to soft breeze
                    set slack to 0
                    emit land

                ## steer (#)

                Turns into the wind.

                    Where _next_ is *wind*
                    Then set wind to next
                    emit land

                ## reel in (#)

                    Then set slack to 0
                    emit land

                ## pause (#)

                    Then set slack to 1

                ## let out (#)

                    Where _line length_ is *count*
                    And _height_ is *integer*
                    Then set slack to line length
                    emit climb with height, loose -> yes

                ## Engine

                    options: length
                    reports: events
                    shows:
                        wind
                    does:
                        steer
                        reel in
                        pause
                        let out
                        restart: new kite
                """

        Scenario: what reports events gives them, and what reports none gives nothing
            When I write the game's interface in typescript
            Then the written text should hold:
                """
                export interface Engine {
                snapshot(): Snapshot;
                /** Turns into the wind. */
                steer(next: Wind): KiteEvent[];
                reelIn(): KiteEvent[];
                pause(): void;
                letOut(lineLength: number, height: number): KiteEvent[];
                restart(): KiteEvent[];
                }
                """

        Scenario: the engine over the typescript game keeps the state and gives the events
            When I write the game's engine in typescript
            Then the written text should hold:
                """
                let state: KiteState = newKite(options).state;
                return {
                snapshot: (): Snapshot => ({
                wind: state.wind,
                }),
                steer(next) {
                const result = steer(state, next);
                state = result.state;
                return result.events;
                },
                reelIn() {
                const result = reelIn(state);
                state = result.state;
                return result.events;
                },
                pause() {
                state = pause(state);
                },
                letOut(lineLength, height) {
                const result = letOut(state, lineLength, height);
                state = result.state;
                return result.events;
                },
                restart() {
                const result = newKite(options);
                state = result.state;
                return result.events;
                },
                };
                }
                """

        Scenario: the engine over the rust game reads the events from a flat array
            When I write the game's engine in rust
            Then the written text should hold:
                """
                import { getCountedItems, getRequiredItem } from "hyway/core";
                import type { KiteEvent, Knot, Spot, Wind } from "../typescript/src/index.ts";
                import type { Engine, Snapshot } from "./engine.ts";

                /** Gives a flat array's numbers one after another. */
                type Next = () => number;

                const WIND_WORDS: readonly Wind[] = ["softBreeze", "gale"];

                const getSpot = (next: Next): Spot => ({ x: next(), y: next() });

                const getKnot = (next: Next): Knot => ({ at: getSpot(next), wind: getRequiredItem(WIND_WORDS, next()), before: next() === 0 ? null : getSpot(next) });

                /** The value `read` makes of a flat array's numbers. */
                const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
                let index = 0;
                return read(() => {
                index += 1;
                return getRequiredItem(flat, index - 1);
                });
                };

                /** Reads what each event carries, in the order the game lists its events. */
                const EVENT_READERS: readonly ((next: Next) => KiteEvent)[] = [
                (next) => ({ type: "turn", wind: getRequiredItem(WIND_WORDS, next()), to: next() === 0 ? null : getSpot(next) }),
                (next) => ({ type: "tangle", knots: getCountedItems(next(), () => getKnot(next)), loose: next() === 1, length: next(), height: next(), strain: next() }),
                () => ({ type: "land" }),
                (next) => ({ type: "climb", height: next(), loose: next() === 1 }),
                ];

                /** The events a flat array holds: each one's place in the list above, then what it carries. */
                const getKiteEventList = (flat: Float64Array): KiteEvent[] => {
                let index = 0;
                const next: Next = () => {
                index += 1;
                return getRequiredItem(flat, index - 1);
                };
                const events: KiteEvent[] = [];
                while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, next())(next));
                return events;
                };

                /** Shape of the wasm-bindgen `KiteGame` class (see `rust/src/wasm.rs`). */
                export interface RustGame {
                snapshot(): Float64Array;
                steer(next: string): Float64Array;
                reel_in(): Float64Array;
                pause(): void;
                let_out(lineLength: number, height: number): Float64Array;
                restart(): Float64Array;
                }
                """
            And the written text should hold:
                """
                steer: (next) => getKiteEventList(game.steer(next)),
                reelIn: () => getKiteEventList(game.reel_in()),
                pause: () => {
                game.pause();
                },
                letOut: (lineLength, height) => getKiteEventList(game.let_out(lineLength, height)),
                restart: () => getKiteEventList(game.restart()),
                """

        Scenario: the bindings lay the events out as one flat array
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                use crate::{KiteEvent, KiteState, Knot, Options, Spot, Wind};

                fn flat_usize(each: usize) -> f64 {
                f64::from(u32::try_from(each).expect("the number fits in a u32"))
                }

                fn flat_i64(each: i64) -> f64 {
                f64::from(i32::try_from(each).expect("the number fits in an i32"))
                }

                /// How many items there are, then each.
                fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
                flat.push(flat_usize(items.len()));
                for each in items {
                push(flat, *each);
                }
                }

                fn parse_wind(name: &str) -> Option<Wind> {
                match name {
                "softBreeze" => Some(Wind::SoftBreeze),
                "gale" => Some(Wind::Gale),
                _ => None,
                }
                }

                fn wind_place(each: Wind) -> f64 {
                match each {
                Wind::SoftBreeze => 0.0,
                Wind::Gale => 1.0,
                }
                }

                fn push_spot(flat: &mut Vec<f64>, each: Spot) {
                flat.push(f64::from(each.x));
                flat.push(f64::from(each.y));
                }

                fn push_knot(flat: &mut Vec<f64>, each: Knot) {
                push_spot(flat, each.at);
                flat.push(wind_place(each.wind));
                if let Some(each) = each.before {
                flat.push(1.0);
                push_spot(flat, each);
                } else {
                flat.push(0.0);
                }
                }

                fn push_event(flat: &mut Vec<f64>, event: &KiteEvent) {
                match event {
                KiteEvent::Turn { wind, to } => {
                flat.push(0.0);
                flat.push(wind_place(*wind));
                if let Some(each) = to {
                flat.push(1.0);
                push_spot(flat, *each);
                } else {
                flat.push(0.0);
                }
                }
                KiteEvent::Tangle { knots, loose, length, height, strain } => {
                flat.push(1.0);
                push_each(flat, knots, push_knot);
                flat.push(f64::from(u8::from(*loose)));
                flat.push(flat_usize(*length));
                flat.push(flat_i64(*height));
                flat.push(*strain);
                }
                KiteEvent::Land => {
                flat.push(2.0);
                }
                KiteEvent::Climb { height, loose } => {
                flat.extend([3.0, flat_i64(*height), f64::from(u8::from(*loose))]);
                }
                }
                }

                /// Each event as its place among the game's events, then what it carries.
                fn flat_events(events: &[KiteEvent]) -> Vec<f64> {
                let mut flat = Vec::new();
                for event in events {
                push_event(&mut flat, event);
                }
                flat
                }
                """
            And the written text should hold:
                """
                /// Turns into the wind.
                pub fn steer(&mut self, next: &str) -> Vec<f64> {
                parse_wind(next).map_or_else(Vec::new, |read| flat_events(&self.state.steer(read)))
                }

                pub fn reel_in(&mut self) -> Vec<f64> {
                flat_events(&self.state.reel_in())
                }

                pub fn pause(&mut self) {
                self.state.pause();
                }

                pub fn let_out(&mut self, line_length: usize, height: i64) -> Vec<f64> {
                flat_events(&self.state.let_out(line_length, height))
                }

                pub fn restart(&mut self) -> Vec<f64> {
                let (state, events) = KiteState::new_kite(self.options);
                self.state = state;
                flat_events(&events)
                }
                """

        Scenario Outline: <part> in <language>: <case>
            Given the hyway game:
                """
                # Kite

                ## options (*)

                    length: { type: count, default: 9 }

                <heading>

                    tug:
                        by: <type>

                ## kite state ($)

                    options

                ## new kite (+)

                    Where _options_
                    Then emit tug with by -> 1

                ## Engine

                    options: length
                    reports: <reported>
                    does:
                        restart: new kite
                """
            Then writing the game's <part> in <language> should fail with '<message>'

            Examples:
                | part      | language   | case                             | heading           | type                    | reported | message                                                                             |
                | engine    | rust       | a value no flat array carries    | ## kite event (!) | text                    | events   | hyway cannot report "tug" with "by", a text, through an engine yet                  |
                | bindings  | rust       | a value no flat array carries    | ## kite event (!) | text                    | events   | hyway cannot report "tug" with "by", a text, through an engine yet                  |
                | bindings  | rust       | a list of what no array carries  | ## kite event (!) | list of text            | events   | hyway cannot report "tug" with "by", a list of text, through an engine yet          |
                | interface | typescript | a game without events            | ## kite word (\|) | text                    | events   | hyway cannot find the events the engine reports                                     |
                | interface | typescript | anything but events              | ## kite event (!) | text                    | news     | hyway cannot report "news" through an engine: only events                           |

    Rule: An engine shows values however deep they are, and may restart with something kept

        Background:
            Given the hyway wrapping:
                """
                # spot (@)

                    x: { type: integer, rust: i32 }
                    y: { type: integer, rust: i32 }

                    Wraps
                        In typescript, GridSpot from pond/core
                        In rust, GridSpot from pond_core::spots
                """
            And the hyway game:
                """
                # 99 lilies

                ## options (*)

                    size: { type: count, default: 9 }

                ## colour (|)

                    white: Plain.
                    pink: Rare.

                ## lily (@)

                    colour
                    at: spot
                    petals: list of count

                ## bud (@)

                    at: spot
                    opens: count or nothing

                ## pond state ($)

                    options
                    lilies: list of lily
                    buds: list of bud
                    rows: list of list of count
                    picked: list of colour or nothing
                    best: count
                    queue:
                        type: list of count
                        rust: VecDeque<usize>

                ## new pond (+)

                    Where _options_
                    Then set lilies to no lilies
                    set buds to no buds
                    set rows to no rows
                    set picked to nothing
                    set best to 0
                    set queue to no queue

                ## first buds (%)

                The buds that open first.

                    Providing list of *bud*
                    Then give buds

                ## play again (#)

                    Then set lilies to no lilies

                ## move (#)

                    Then set best to 1

                ## Engine

                    options: size
                    shows:
                        lilies
                        buds
                        rows
                        picked
                        queue
                    does:
                        restart: play again
                        move
                        first buds
                """

        Scenario: the bindings lay each value out as one flat array, under a class named for the title
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                fn push_lily(flat: &mut Vec<f64>, each: &Lily) {
                flat.push(colour_place(each.colour));
                push_spot(flat, each.at);
                flat.push(flat_usize(each.petals.len()));
                for each in &each.petals {
                flat.push(flat_usize(*each));
                }
                }

                fn push_bud(flat: &mut Vec<f64>, each: Bud) {
                push_spot(flat, each.at);
                if let Some(each) = each.opens {
                flat.push(1.0);
                flat.push(flat_usize(each));
                } else {
                flat.push(0.0);
                }
                }

                #[wasm_bindgen(js_name = Game99Lilies)]
                """
            And the written text should hold:
                """
                let state = PondState::new_pond(options);
                Game { state }
                """
            And the written text should hold:
                """
                #[must_use]
                pub fn snapshot(&self) -> Vec<f64> {
                let mut numbers = Vec::new();
                let flat = &mut numbers;
                flat.push(flat_usize(self.state.lilies.len()));
                for each in &self.state.lilies {
                push_lily(flat, each);
                }
                """
            And the written text should hold:
                """
                for each in &self.state.rows {
                flat.push(flat_usize(each.len()));
                for each in each {
                flat.push(flat_usize(*each));
                }
                }
                """
            And the written text should hold:
                """
                if let Some(each) = &self.state.picked {
                flat.push(1.0);
                flat.push(flat_usize(each.len()));
                for each in each {
                flat.push(colour_place(*each));
                }
                } else {
                flat.push(0.0);
                }
                """
            And the written text should hold:
                """
                pub fn restart(&mut self) {
                self.state.play_again();
                }
                """

        Scenario: what does a thing rust has a word for goes by the name the map gives it
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                pub fn apply_move(&mut self) {
                self.state.apply_move();
                }
                """
            When I write the game's engine in rust
            Then the written text should hold:
                """
                move: () => {
                game.apply_move();
                },
                """

        Scenario: the engine over the rust game reads each value from its flat array
            When I write the game's engine in rust
            Then the written text should hold:
                """
                const getLily = (next: Next): Lily => ({ colour: getRequiredItem(COLOUR_WORDS, next()), at: getSpot(next), petals: getCountedItems(next(), () => next()) });

                const getBud = (next: Next): Bud => ({ at: getSpot(next), opens: next() === 0 ? null : next() });

                /** The value `read` makes of a flat array's numbers. */
                const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
                let index = 0;
                return read(() => {
                index += 1;
                return getRequiredItem(flat, index - 1);
                });
                };
                """
            And the written text should hold:
                """
                lilies: getCountedItems(next(), () => getLily(next)),
                """

        Scenario: the engine over the typescript game starts it and restarts it in two ways
            When I write the game's engine in typescript
            Then the written text should hold:
                """
                let state: PondState = newPond(options);
                return {
                snapshot: (): Snapshot => ({
                lilies: state.lilies,
                buds: state.buds,
                rows: state.rows,
                picked: state.picked,
                queue: state.queue,
                }),
                restart() {
                state = playAgain(state);
                },
                move() {
                state = move(state);
                },
                firstBuds: () => [...getFirstBuds(state)],
                };
                }
                """

        Scenario: a snapshot lends the game's lists, which a renderer may read and not change
            When I write the game's interface in typescript
            Then the written text should hold:
                """
                export interface Snapshot {
                lilies: readonly Lily[];
                buds: readonly Bud[];
                rows: readonly number[][];
                picked: readonly Colour[] | null;
                queue: readonly number[];
                }
                """
            And the written text should hold:
                """
                firstBuds(): Bud[];
                """

        Scenario: the bindings go through a list with two ends, which is not one piece of memory
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                flat.push(flat_usize(self.state.queue.len()));
                for each in &self.state.queue {
                flat.push(flat_usize(*each));
                }
                numbers
                """

        Scenario: a value with parts that is only worked out when asked is a flat array of its own
            When I write the game's bindings in rust
            Then the written text should hold:
                """
                /// As one flat array, each list after its length. The buds that open first.
                #[must_use]
                pub fn first_buds(&self) -> Vec<f64> {
                """
            When I write the game's engine in rust
            Then the written text should hold:
                """
                firstBuds: () => getFlatValue(game.first_buds(), (next) => getCountedItems(next(), () => getBud(next))),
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
                    notes: list of text
                    sign: mark

                ## brightness (%)

                    Providing *count*
                    Then give level

                ## new lamp (+)

                    Where _options_
                    Then set mode to warm

                ## dim (#)

                    Where _amount_ is list of *mark*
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
                | engine   | rust       | a value no flat API carries      | level   |        | notes        | flicker | restart: new lamp | hyway cannot show "notes", a list of text, through an engine yet       |
                | bindings | rust       | a value no flat API carries      | level   |        | notes        | flicker | restart: new lamp | hyway cannot show "notes", a list of text, through an engine yet       |
                | engine   | typescript | an item the game does not have   | level   |        | mode         | vanish | restart: new lamp | hyway cannot find an item called "vanish"                              |
                | engine   | typescript | an item that is not a transition | level   |        | mode         | glow: lamp state | restart: new lamp | hyway cannot do "lamp state" through an engine: it is not a transition |
                | engine   | typescript | an input no host can give | level   |        | mode         | dim    | restart: new lamp | hyway cannot give "amount" to "dim" through an engine yet              |
                | bindings | rust       | a second choice                  | level   |        | mode         | blend  | restart: new lamp | hyway cannot give "second" to "blend" through an engine yet            |
                | engine   | rust       | an option the game does not have | size    |        | mode         | new lamp | restart: new lamp | hyway cannot find the option "size"                                  |
                | bindings | rust       | a random the game does not have  | level   | dice   | mode         | new lamp | restart: new lamp | hyway cannot find an item called "dice"                              |

        Scenario: nothing the options and the random suffice for starts a new game
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    level: { type: count, default: 2 }

                ## lamp state ($)

                    options
                    glow: count

                ## lamp at (+)

                    Where _options_
                    And _amount_ is *count*
                    Then set glow to amount

                ## Engine

                    options: level
                    shows:
                        glow
                    does:
                """
            Then writing the game's engine in typescript should fail with "hyway cannot find what starts a new game"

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
