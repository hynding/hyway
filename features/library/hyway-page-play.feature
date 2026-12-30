@typescript @rust
Feature: The hyway language's pages that are pressed and talk back

    Pictures may lie between a board's cells, be pressed, be named and draw the eye. A page may keep
    what the engine answered or reported, play an answer step by step and start games with settings.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Lantern

            Lanterns to light.

            ## most lanterns = 9

            ## options (*)

                lanterns: { type: count, default: 3 }
                brightness: { type: count, default: 5 }

            ## side (|)

                left: West.
                right: East.

            ## status (|)

                playing: Some are dark.
                won: All glow.

            ## light move (@)

                place: count
                side: side

            ## event (!)

                lit:
                    place: count
                    warmth: number
                dimmed:
                    place: count

            ## lantern state ($)

                options
                status
                turns: count
                glowing:
                    type: list of count
                    about: The lanterns that glow.
                last: side
                best: count or nothing

            ## new lantern (+)

                Where _options_
                Then set status to playing
                set turns to 0
                set glowing to no counts
                set last to left
                set best to nothing

            ## light (#)

                Where _place_ is *count*
                And _side_
                Then set turns to turns + 1
                set last to side
                emit lit with place, warmth -> 0.5

            ## blow (#)

                Then set turns to 0

            ## way (%)

                Providing *list of light move or nothing*
                Then give nothing

            ## dark ones (%)

                Providing *count*
                Then give lanterns - length of glowing

            ## Engine

                options: lanterns, brightness
                reports: events
                shows:
                    status
                    turns
                    glowing
                    lanterns
                    last
                    best
                does:
                    light
                    blow
                    restart: new lantern
                    way
                    dark ones
            """

    Rule: A page keeps what it was given until the next action

        Background:
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    shows:
                        Lit: {length of glowing}/{lanterns}
                    message: advice
                    buttons:
                        dark ones: dark ones, answered by dark answer
                    controls:
                        ← Left: light with 0, left
                        Blow out: blow
                        Hint: way, kept as _found way_, answered by way answer
                        Solve: way, played by light every 200 ms, answered by way answer
                    settings:
                        Lanterns: lanterns, from 1 to most lanterns
                    keys:
                        left: light with 0, left
                        up: blow
                        space: light with 1, right
                    leaving: blow when status is playing
                    moving: 90 ms
                    overlay:
                        | status | detail          | text     | button      |
                        | won    | In {turns}      | All lit! | Again: blow |

                ## advice (%)

                    Providing *text*
                    Then let _light_ be first lit in events
                    give "Light one" when light is nothing
                    let _heat_ be warmth of light to 1 place
                    give "Lit {place of light} at {heat}"

                ## dark answer (%)

                    Where _many_ is *count*
                    Providing *text*
                    Then give "{many} dark"

                ## way answer (%)

                    Where _moves_ is list of *light move* or nothing
                    Providing *text*
                    Then give "No way" when moves is nothing
                    give "Glowing: {glowing}"

                ## width (%)

                    Providing *number*
                    Then give lanterns * 1.5

                ## height = 2

                ## Board

                    Then draw lantern at 0 across, 0.5 down, 1.5 wide
                        glowing when found way is nothing
                """

        Scenario Outline: the page has <what>
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                                  | code                                                                                                                                          |
                | a place for what it keeps             | const NOTHING_KEPT: Kept = { events: [], foundWay: null };                                                                                    |
                | a snapshot with what it keeps         | const getView = (): View => ({ ...engine.snapshot(), ...kept });                                                                              |
                | a text that is worked out             | getTexts: (snapshot) => ({ "lit": `${snapshot.glowing.length}/${snapshot.lanterns}` }),                                                       |
                | the game's status for its styles      | getStatus: (snapshot) => snapshot.status,                                                                                                     |
                | a message                             | getMessage: (snapshot) => getAdvice(snapshot),                                                                                                |
                | the first event of a kind, or nothing | const light = state.events.find((event) => event.type === "lit") ?? null;                                                                     |
                | a number with one decimal             | const heat = light.warmth.toFixed(1);                                                                                                         |
                | a list in a text                      | return `Glowing: ${state.glowing.join(" ")}`;                                                                                                 |
                | a control that reports what it did    | "left": () => { report(engine.light(0, "left")); },                                                                                           |
                | a control that has nothing to report  | "blow-out": () => { engine.blow(); report(); },                                                                                               |
                | an answer that is kept                | "hint": () => { kept = { ...NOTHING_KEPT, foundWay: engine.way() }; return getWayAnswer(getView(), kept.foundWay); },                         |
                | an answer that is not                 | "dark-ones": () => { report(); return getDarkAnswer(engine.darkOnes()); },                                                                    |
                | an answer that is played              | steps: (asked ?? []).map((step) => () => { report(engine.light(step.place, step.side)); }),                                                   |
                | how fast it is played                 | ms: 200,                                                                                                                                      |
                | an engine for each game               | let engine = createEngine(DEFAULT_OPTIONS);                                                                                                   |
                | a key that hands values over          | { code: "Space", press: () => { report(engine.light(1, "right")); } },                                                                        |
                | one direction that does something     | case "up": engine.blow(); report(); break;                                                                                                    |
                | what leaving does and reports         | onLeave: (snapshot) => { if (snapshot.status === "playing") { engine.blow(); report(); } },                                                   |
                | an overlay with a smaller line        | case "won": return { text: "All lit!", detail: `In ${snapshot.turns}`, button: { label: "Again", press: () => { engine.blow(); report(); } } }; |
                | a size of its own                     | return { size: { width: getWidth(snapshot), height: HEIGHT }, sprites, getSlideMs: () => SLIDE_MS, moment: snapshot.events };                 |
                | the options of the game               | import { DEFAULT_OPTIONS, type Event, type LightMove, type Options } from "../typescript/src/index.ts";                                       |

        Scenario: directions that do nothing are still told apart
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                case "down":
                case "right":
                break;
                """

        Scenario: the page as HTML
            When I write the page file "ui/dom-elements/index.html" of the game "lantern"
            Then the written text should hold:
                """
                <div id="stage" class="stage">
                <div id="board" class="board"></div>
                <div id="overlay" class="overlay" hidden>
                <p id="overlay-text"></p>
                <small id="overlay-detail"></small>
                <button id="overlay-button"></button>
                </div>
                </div>
                <p id="answer" class="message" role="status"></p>
                <nav class="controls" aria-label="Controls">
                <button id="left" type="button">← Left</button>
                <button id="blow-out" type="button">Blow out</button>
                <button id="hint" type="button">Hint</button>
                <button id="solve" type="button">Solve</button>
                </nav>
                <form id="settings" class="settings" aria-label="New game">
                <label><span>Lanterns</span> <input type="number" name="lanterns" min="1" max="9" value="3" required /></label>
                <p id="settings-problem" class="problem" role="alert"></p>
                <button type="submit">New game</button>
                </form>
                </main>
                """

        Scenario: settings start a game with what they ask for, and the other options
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                const readSettings = (form: SettingsForm): Options => ({
                ...DEFAULT_OPTIONS,
                lanterns: form.getNumber("lanterns"),
                });
                """
            And the written text should hold:
                """
                settings: {
                apply: (form) => {
                engine = createEngine(readSettings(form));
                report();
                },
                },
                """

        Scenario: the page starts in typescript with whatever options it is asked for
            When I write the page file "ui/dom-canvas/typescript.ts" of the game "lantern"
            Then the written text should hold:
                """
                startGamePage(getPage((options) => createTypeScriptEngine(options)), board);
                """

        Scenario: the page starts in rust once the typescript game has nothing against the options
            When I write the page file "ui/dom-canvas/rust.ts" of the game "lantern"
            Then the written text should hold:
                """
                startGamePage(getPage((options) => {
                // The TypeScript game says what is wrong with options that stop the Rust one for good.
                createTypeScriptEngine(options);
                return createRustEngine(new LanternGame(options.lanterns, options.brightness));
                }), board);
                """

    Rule: A page may keep only what it was reported, or only an answer

        Scenario: only an answer is kept, and every option has a setting
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    controls:
                        Hint: way, kept as _found way_, answered by way answer
                        Light: light with 2, right
                    settings:
                        Lanterns: lanterns, from 1 to 7
                        How bright: brightness, from 1 to 5

                ## way answer (%)

                    Where _moves_ is list of *light move* or nothing
                    Providing *text*
                    Then give "No way" when moves is nothing, otherwise "This way"

                ## width = 3

                ## height = 2

                ## Board

                    Then draw lantern at 1 across, 1 down, 2 high, centred when found way is nothing
                """
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                const NOTHING_KEPT: Kept = { foundWay: null };
                """
            And the written text should hold:
                """
                const report: Report = () => { kept = NOTHING_KEPT; };
                """
            And the written text should hold:
                """
                "light": () => { engine.light(2, "right"); report(); },
                """
            And the written text should hold:
                """
                const readSettings = (form: SettingsForm): Options => ({
                lanterns: form.getNumber("lanterns"),
                brightness: form.getNumber("brightness"),
                });
                """
            And the written text should hold:
                """
                return { size: { width: WIDTH, height: HEIGHT }, sprites };
                """

        Scenario: a page that keeps nothing plays an answer and starts games too
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    controls:
                        Solve: way, played by light every 200 ms, answered by way answer
                    settings:
                        Lanterns: lanterns, from 1 to 7

                ## way answer (%)

                    Where _moves_ is list of *light move* or nothing
                    Providing *text*
                    Then give "No way" when moves is nothing, otherwise "This way"

                ## width = 3

                ## height = 2

                ## Board

                    Then draw lantern at 1 across, 1 down
                """
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                "solve": () => {
                const asked = engine.way();
                return {
                answer: getWayAnswer(asked),
                ms: 200,
                steps: (asked ?? []).map((step) => () => { engine.light(step.place, step.side); }),
                };
                },
                },
                settings: {
                apply: (form) => {
                engine = createEngine(readSettings(form));
                },
                },
                """

    Rule: A drawing says where it is, how large, and what it does

        Scenario Outline: a picture <what>
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    moving: 90 ms

                ## width = 3

                ## height = 2

                ## Board

                    Then let _spot_ be a grid point with x -> 1, y -> 1
                    draw lantern at <place>
                        <ending>
                """
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                sprites.push({ url: "../svg/lantern.svg", <fields> });
                """

            Examples:
                | what                             | place                                   | ending                                 | fields                                                                                      |
                | has its middle at a place        | turns / 2 across, 1.5 down              | centred                                | at: { x: snapshot.turns / 2, y: 1.5 }, isCentred: true                                      |
                | is as high as wide               | 0 across, 0 down, turns + 1 wide        | popping in                             | at: { x: 0, y: 0 }, size: snapshot.turns + 1, isPoppingIn: true                             |
                | is one cell wide                 | 0 across, 0 down, 2 high                | dropping in                            | at: { x: 0, y: 0 }, size: { width: 1, height: 2 }, isDroppingIn: true                       |
                | is wide and high                 | 0 across, 0 down, 3 wide, 2 high        | fading out                             | at: { x: 0, y: 0 }, size: { width: 3, height: 2 }, isFadingOut: true                        |
                | is turned under its line         | spot                                    | turned to turns                        | at: spot, turn: snapshot.turns                                                              |
                | slides by its name               | spot                                    | sliding                                | at: spot, id: "lantern"                                                                     |
                | slides by a number               | spot, popping in                        | sliding as turns + 2                   | at: spot, id: snapshot.turns + 2, isPoppingIn: true                                         |
                | has its blanks filled            | spot                                    | with hue -> turns, line colour -> "#fff" | at: spot, blanks: { hue: snapshot.turns, "line colour": "#fff" }                          |
                | shakes                           | spot                                    | shaking when turns > 1                 | at: spot, isShaking: snapshot.turns > 1                                                     |
                | glows                            | spot                                    | glowing when status is won             | at: spot, isGlowing: snapshot.status === "won"                                              |
                | is pressed                       | spot                                    | pressed: light with turns, right       | at: spot, press: () => { engine.light(snapshot.turns, "right"); }                           |
                | is named                         | spot                                    | named: Lantern {turns + 1}: {glowing}  | at: spot, name: `Lantern ${snapshot.turns + 1}: ${snapshot.glowing.join(" ")}`              |

        Scenario: a pressed picture hands the scene its engine
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern

                ## width = 3

                ## height = 2

                ## Board

                    Then each _place_ in 0 up to lanterns
                        draw lantern at place across, 0 down
                            pressed: light with place, left
                """
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                function getScene(snapshot: Snapshot, engine: Engine): BoardScene {
                """
            And the written text should hold:
                """
                getScene: (snapshot) => getScene(snapshot, engine),
                """

    Rule: A page works numbers out and rounds them

        Scenario Outline: <expression>
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern

                ## share (%)

                    Where _shares_ is list of *number*
                    Providing *<type>*
                    Then give <expression>

                ## width = 3

                ## height = 2

                ## Board

                    Then draw lantern at 0 across, 0 down
                """
            When I write the page file "ui/page.ts" of the game "lantern"
            Then the written text should hold:
                """
                return <code>;
                """

            Examples:
                | expression                                       | type   | code                                                |
                | 0.45 + 0.55 * required item of shares, 0         | number | 0.45 + 0.55 * getRequiredItem(shares, 0)            |
                | nearest whole of 6 * required item of shares, 1  | count  | Math.round(6 * getRequiredItem(shares, 1))          |
                | turns to 2 places                                | text   | state.turns.toFixed(2)                              |
                | turns / 3 to 2 places                            | text   | (state.turns / 3).toFixed(2)                        |
                | "{glowing}"                                      | text   | state.glowing.join(" ")                             |

        Scenario Outline: <expression> is for pages only, so rust does not write it
            Given the hyway topic:
                """
                # Lantern sums

                ## sum (%)

                    Where _share_ is *number*
                    Providing *<type>*
                    Then give <expression>
                """
            Then writing the hyway item "sum" in rust should fail with '<message>'

            Examples:
                | expression             | type   | message                                             |
                | nearest whole of share | count  | hyway cannot write "nearest whole of" in rust yet   |
                | share to 2 places      | text   | hyway cannot write "to ... places" in rust yet      |

    Rule: What a page cannot do is refused

        Scenario Outline: under `<label>`, <what> is refused
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    <label>:
                        <line>

                ## way answer (%)

                    Where _moves_ is list of *light move* or nothing
                    Providing *text*
                    Then give "This way"

                ## many answer (%)

                    Where _many_ is *count*
                    Providing *text*
                    Then give "{many}"

                ## width = 3

                ## height = 2

                ## Board

                    Then draw lantern at 0 across, 0 down
                """
            Then writing the page of the game "lantern" should fail with:
                """
                <message>
                """

            Examples:
                | label    | what                               | line                                                              | message                                                                                  |
                | controls | a value of another type            | Left: light with status, left                                     | hyway cannot do "light" there: it takes count, side                                      |
                | controls | too few values                     | Left: light with 1                                                | hyway cannot do "light" there: it takes count, side                                      |
                | controls | an answer nobody tells             | Hint: way, kept as _found way_                                    | hyway cannot show what "Hint" asks: it says no "answered by"                             |
                | controls | playing what is no list            | Solve: dark ones, played by light every 9 ms, answered by many answer | hyway cannot play "dark ones", which is no list                                      |
                | controls | playing what takes something else  | Solve: way, played by sing every 9 ms, answered by way answer     | hyway cannot find "sing" among what the engine does                                      |
                | controls | a label with the page's own id     | Board: blow                                                       | hyway cannot call "Board" "board" on a page: that is taken                               |
                | controls | a label of symbols alone           | ←: blow                                                           | hyway cannot call "←" "" on a page: that is taken                                        |
                | settings | what is no option                  | Turns: turns, from 1 to 9                                         | hyway cannot find "turns" among the options                                              |
                | settings | an end that is no number           | Lanterns: lanterns, from 1 to status                              | hyway cannot say how far "lanterns" goes: that is no number                              |
                | settings | a line without its ends            | Lanterns: lanterns                                                | hyway cannot ask for "lanterns" on a page: it does not say from what number to what      |
                | settings | a line that is no setting          | Lanterns: 3 lanterns!                                             | hyway cannot read "Lanterns: 3 lanterns!" in a page                                      |
                | settings | a start that is no number          | Lanterns: lanterns, from status to 9                              | hyway cannot say where "lanterns" starts: that is no number of the game's                |
                | settings | no number of what always is        | Lanterns: lanterns, from 1 to 9, or No lanterns                   | hyway cannot ask for "lanterns" on a page: it is never nothing                           |

        Scenario Outline: <what> is refused
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    <page>

                ## width = 3

                ## <height>

                ## Board

                    Then draw <drawing>
                        <ending>
                """
            Then writing the page of the game "lantern" should fail with:
                """
                <message>
                """

            Examples:
                | what                             | page            | height     | drawing                       | ending             | message                                                                                                                               |
                | a message that is no text        | message: turns  | height = 2 | lantern at 0 across, 0 down   | centred            | hyway cannot show a message that is no text                                                                                           |
                | a board with no height           | help: Light up. | tall = 2   | lantern at 0 across, 0 down   | centred            | hyway cannot size the board: the engine does not show its height                                                                      |
                | an ending no drawing has         | help: Light up. | height = 2 | lantern at 0 across, 0 down   | singing            | hyway cannot read this sentence yet: "singing"                                                                                        |
                | a shake with no time             | help: Light up. | height = 2 | lantern at 0 across, 0 down   | shaking when turns > 1 | hyway cannot move a picture on a page that does not say how long it takes with "moving": "draw lantern at 0 across, 0 down"        |

        Scenario: the arrows together and one by one are refused
            Given the hyway topic:
                """
                # Lantern page

                ## Page

                    title: Lantern
                    keys:
                        arrows: light
                        left: blow

                ## width = 3

                ## height = 2

                ## Board

                    Then draw lantern at 0 across, 0 down
                """
            Then writing the page of the game "lantern" should fail with:
                """
                hyway cannot have "arrows" and "left" as keys
                """
