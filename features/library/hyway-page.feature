@typescript @rust
Feature: The hyway language's pages

    A page file says what a player sees and does (`## Page`) and what the board shows (`## Board`).

    Rule: A game's page file writes the page its game has

        Scenario Outline: <file> of <game> is written from its hyway files, whatever its layout
            Given the hyway game "games/<game>/hyway/game.hyway" with every topic under "games/<game>/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the page file "<file>" of the game "<game>"
            Then the file "games/<game>/<file>" should be the written text, whatever its layout

            Examples:
                | game      | file                          |
                | snake     | ui/dom-elements/typescript.ts |
                | snake     | ui/dom-elements/rust.ts       |
                | snake     | ui/dom-canvas/typescript.ts   |
                | snake     | ui/dom-canvas/rust.ts         |
                | 2048      | ui/dom-elements/typescript.ts |
                | ice-slide | ui/dom-canvas/rust.ts         |
                | shepherd  | ui/dom-canvas/typescript.ts   |
                | queue-sort | ui/dom-elements/typescript.ts |
                | queue-sort | ui/dom-canvas/rust.ts        |
                | runner    | ui/dom-elements/typescript.ts |
                | runner    | ui/dom-canvas/rust.ts         |
                | runner    | ui/styles.css                 |
                | match-tile-group | ui/styles.css          |

        Scenario Outline: Snake's page has <what>
            Given the hyway game "games/snake/hyway/game.hyway" with every topic under "games/snake/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the page file "ui/page.ts" of the game "snake"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                            | code                                                                                                                            |
                | a number under its label        | getTexts: (snapshot) => ({ "score": String(snapshot.score) }),                                                                  |
                | a button that changes picture   | "pause-icon": snapshot.status === "paused" ? "../svg/icon-play.svg" : "../svg/icon-pause.svg"                                   |
                | an overlay by the status        | case "won": return { url: "../svg/icon-trophy.svg", text: "You win!" };                                                         |
                | arrows that steer               | onDirection: (direction) => { engine.setDirection(direction); },                                                                |
                | a clock that runs while playing | getDelay: (snapshot) => snapshot.status === "playing" ? snapshot.intervalMs : null,                                             |
                | a pause for who looks away      | onLeave: (snapshot) => { if (snapshot.status === "playing") engine.togglePause(); },                                            |
                | food while there is any         | if (snapshot.food !== null) sprites.push({ url: "../svg/food.svg", at: snapshot.food });                                        |
                | a head that faces its direction | at: getRequiredItem(snapshot.snake, 0), turn: getDirectionDegrees(snapshot.direction) });                                       |

    Rule: A page says only what its engine shows and does

        Background:
            Given the hyway wrappings under "languages/hyway"
            And the hyway game:
                """
                # Moth

                A moth in the dark.

                ## options (*)

                    width: { type: count, default: 2 }
                    height: { type: count, default: 2 }

                ## mood (|)

                    calm: Nothing glows.
                    lit: Something glows.

                ## moth state ($)

                    options
                    mood
                    moth: grid point
                    lamp: grid point or nothing
                    angle: count
                    turns ago: count or nothing

                ## new moth (+)

                    Where _options_
                    Then set mood to calm
                    set moth to a grid point with x -> 0, y -> 0
                    set lamp to nothing
                    set angle to 0
                    set turns ago to nothing

                ## flap (#)

                    Then set angle to angle + 1

                ## turn (#)

                    Where _amount_ is *count*
                    Then set angle to amount

                ## height above (%)

                    Providing *integer*
                    Then give y of moth

                ## Engine

                    options: width, height
                    shows:
                        width
                        height
                        mood
                        moth
                        lamp
                        angle
                        turns ago
                    does:
                        flap
                        turn
                        restart: new moth
                        rise: height above
                """

        Scenario: a page whose pictures move and whose texts are worked out
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    shows:
                        Last lit: turns ago
                        Angle: angle
                    buttons:
                        rise: rise, answered by height
                        restart: restart
                    moving: 40 ms a cell when angle > 0
                    help: Press <f> when lost.
                    overlay:
                        | mood | picture | text              | button      |
                        | lit  | lamp    | Lit at {turns}    | Again: flap |

                ## widest angle = 90

                The most a moth turns.

                ## height (%)

                    Where _above_ is *integer*
                    Providing *text*
                    Then give "On the ground when low" when above is 0
                    give "{above} up"

                ## turns (%)

                    Providing *text*
                    Then give "{angle} turns"

                ## Board

                    Then draw moth {angle} light at moth, turned to angle, sliding as angle, popping in, fading out
                    draw dark moth at moth, sliding when angle > widest angle
                """
            When I write the page file "ui/page.ts" of the game "moth"
            Then the written text should be:
                """
                import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
                import type { Engine, Snapshot } from "./engine.ts";

                /** The most a moth turns. */
                const WIDEST_ANGLE = 90;

                function getHeight(above: number): string {
                  if (above === 0) return "On the ground when low";
                  return `${above} up`;
                }

                function getTurns(state: Snapshot): string {
                  return `${state.angle} turns`;
                }

                /** What covers the board, by the mood. */
                function getOverlay(snapshot: Snapshot, engine: Engine): PageOverlay | null {
                switch (snapshot.mood) {
                case "lit": return { url: "../svg/lamp.svg", text: `Lit at ${getTurns(snapshot)}`, button: { label: "Again", press: () => { engine.flap(); } } };
                case "calm":
                return null;
                }
                }

                /** How long a picture takes to slide over one cell, in milliseconds. */
                const SLIDE_MS = 40;

                /** What the board shows of a snapshot, back to front. */
                function getScene(snapshot: Snapshot): BoardScene {
                  const sprites: BoardSprite[] = [];
                  sprites.push({ url: `../svg/moth-${snapshot.angle}-light.svg`, at: snapshot.moth, turn: snapshot.angle, id: snapshot.angle, isPoppingIn: true, isFadingOut: true });
                  if (snapshot.angle > WIDEST_ANGLE) {
                    sprites.push({ url: "../svg/dark-moth.svg", at: snapshot.moth, id: "dark moth" });
                  }
                  return { size: { width: snapshot.width, height: snapshot.height }, sprites, getSlideMs: snapshot.angle > 0 ? (cells) => cells * SLIDE_MS : null };
                }

                /** The game's page over the engine of either language: what it shows, and what a player does. */
                export function getPage(engine: Engine): GamePage<Snapshot> {
                return {
                getSnapshot: () => engine.snapshot(),
                getScene,
                getTexts: (snapshot) => ({ "last-lit": snapshot.turnsAgo === null ? "–" : String(snapshot.turnsAgo), "angle": String(snapshot.angle) }),
                getPictures: () => ({  }),
                getOverlay: (snapshot) => getOverlay(snapshot, engine),
                buttons: {
                "restart": () => { engine.restart(); },
                },
                questions: {
                "rise": () => getHeight(engine.rise()),
                },
                keys: [
                ],
                };
                }

                """
            When I write the page file "ui/dom-elements/index.html" of the game "moth"
            Then the written text should hold:
                """
                <span id="answer" class="answer" aria-live="polite"></span>
                </p>
                """
            And the written text should hold:
                """
                <p id="overlay-text"></p>
                <button id="overlay-button"></button>
                </div>
                </div>
                <p class="help">Press &lt;f&gt; when lost.</p>
                """

        Scenario: every slide takes as long, and an answer may read what the page shows
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    buttons:
                        rise: rise, answered by height
                    moving: 90 ms

                ## height (%)

                    Where _above_ is *integer*
                    Providing *text*
                    Then give "{above} up, at {angle}"

                ## Board

                    Then draw moth at moth, sliding
                """
            When I write the page file "ui/page.ts" of the game "moth"
            Then the written text should hold:
                """
                sprites, getSlideMs: () => SLIDE_MS };
                """
            And the written text should hold:
                """
                "rise": () => getHeight(engine.snapshot(), engine.rise()),
                """

        Scenario Outline: what a page file defines <what>
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    buttons:
                        rise: rise, answered by <answer>
                        restart: restart

                ## height (<kind>)

                    Where _above_ is *<taken>*
                    <providing>
                    Then <sentence>

                ## Board

                    Then draw moth at moth
                """
            Then writing the page of the game "moth" should fail with:
                """
                <message>
                """

            Examples:
                | what                         | kind | taken   | providing        | sentence           | answer | message                                                                                   |
                | must be there to answer      | %    | integer | Providing *text* | give "{above} up"  | depth  | hyway cannot find "depth" among the page's own items                                      |
                | answers with a text          | %    | integer | Providing *count* | give 1            | height | hyway cannot answer "rise" by "height": it must take integer and provide text             |
                | takes what the engine gives  | %    | mood    | Providing *text* | give "Dark"        | height | hyway cannot answer "rise" by "height": it must take integer and provide text             |
                | changes nothing in the game  | #    | count   | Providing *text* | set angle to above | height | hyway cannot write "height" in a page, which only works out what it shows                 |

        Scenario: what a page file defines is not part of the game
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth

                ## height (%)

                    Providing *text*
                    Then give "{angle} up"
                """
            Then writing the hyway item "height" in typescript should fail with 'hyway cannot find an item called "height"'

        Scenario: a text is not written in rust yet
            Given the hyway topic:
                """
                # Moth talk

                ## talk (%)

                    Providing *text*
                    Then give "{angle} up"
                """
            Then writing the hyway item "talk" in rust should fail with 'hyway cannot write a text in rust yet, but as the message of a refusal'

        Scenario: a page with little to say
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth & <friends>
                    buttons:
                        restart: restart
                    keys:
                        f: flap
                    leaving: flap

                ## Board

                    Then draw moth at moth, turned to angle
                """
            When I write the page file "ui/page.ts" of the game "moth"
            Then the written text should be:
                """
                import type { BoardScene, BoardSprite, GamePage } from "hyway/web";
                import type { Engine, Snapshot } from "./engine.ts";

                /** What the board shows of a snapshot, back to front. */
                function getScene(snapshot: Snapshot): BoardScene {
                  const sprites: BoardSprite[] = [];
                  sprites.push({ url: "../svg/moth.svg", at: snapshot.moth, turn: snapshot.angle });
                  return { size: { width: snapshot.width, height: snapshot.height }, sprites };
                }

                /** The game's page over the engine of either language: what it shows, and what a player does. */
                export function getPage(engine: Engine): GamePage<Snapshot> {
                return {
                getSnapshot: () => engine.snapshot(),
                getScene,
                getTexts: () => ({  }),
                getPictures: () => ({  }),
                buttons: {
                "restart": () => { engine.restart(); },
                },
                keys: [
                { code: "KeyF", press: () => { engine.flap(); } },
                ],
                onLeave: () => { engine.flap(); },
                };
                }

                """
            When I write the page file "ui/dom-canvas/index.html" of the game "moth"
            Then the written text should hold:
                """
                <title>Moth &amp; &lt;friends&gt; · Canvas</title>
                """
            And the written text should hold:
                """
                <canvas id="board" class="board"></canvas>
                </div>
                """
            When I write the page file "ui/dom-canvas/rust.ts" of the game "moth"
            Then the written text should hold:
                """
                const engine = createRustEngine(new MothGame(DEFAULT_OPTIONS.width, DEFAULT_OPTIONS.height));
                """

        Scenario Outline: <what> is refused
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    <line>

                ## Board

                    Then draw moth at moth
                """
            Then writing the page of the game "moth" should fail with:
                """
                <message>
                """

            Examples:
                | what                             | line                                        | message                                                             |
                | a line a page does not have      | colour: red                                 | hyway cannot read "colour:" in a page                               |
                | a line that says nothing         | red                                         | hyway cannot read "red" in a page                                   |
                | a clock that does not say `every` | ticks: often                               | hyway cannot read "ticks: often" in a page                          |
                | a clock with nothing to do       | ticks: every angle ms                       | hyway cannot find the name "angle ms"                               |
                | something the engine cannot do   | leaving: sing                               | hyway cannot find "sing" among what the engine does                 |
                | an action that takes a value     | leaving: turn when mood is lit              | hyway cannot do "turn" there: it takes count                        |
                | a slide that says no time        | moving: slowly                              | hyway cannot read "moving: slowly" in a page                        |

        Scenario Outline: under `<label>`, <what> is refused
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    <label>:
                        <line>
                        <next>

                ## Board

                    Then draw moth at moth
                """
            Then writing the page of the game "moth" should fail with:
                """
                <message>
                """

            Examples:
                | label   | what                            | line                          | next                           | message                                                               |
                | shows   | a word                          | Mood: mood                    | Angle: angle                   | hyway cannot show "Mood" on a page: it is no number or text           |
                | shows   | what the engine does not show   | High: height above            | Angle: angle                   | hyway cannot find the name "height above"                             |
                | keys    | a key hyway has no name for     | hyper: flap                   | f: flap                        | hyway cannot find the key "hyper"                                     |
                | keys    | steering what takes no direction | arrows: flap                 | f: flap                        | hyway cannot do "flap" there: it takes nothing                        |
                | overlay | a table with no text            | \| mood \| picture \|         | \| calm \| moth \|             | hyway cannot read "\| mood \| picture \|" in a page                   |
                | overlay | a table with other columns      | \| mood \| text \| sound \|   | \| calm \| Dark \| hum \|      | hyway cannot read "\| mood \| text \| sound \|" in a page             |
                | overlay | a value that is no choice       | \| angle \| picture \| text \| | \| calm \| moth \| Dark \|    | hyway cannot find the choice "angle" to cover by                      |
                | overlay | a word the choice does not have | \| mood \| picture \| text \| | \| angry \| moth \| Dark \|    | hyway cannot find "angry" among the words of "mood"                   |
                | overlay | a button that does nothing      | \| mood \| picture \| text \| button \| | \| lit \| moth \| Lit \| Again \| | hyway cannot read "Again" in a page                      |
                | buttons | a question no engine answers    | flap: flap, answered by height | restart: restart              | hyway cannot find "flap" among what the engine works out              |

        Scenario Outline: a board refuses <what>
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth

                ## Board

                    Then <sentence>
                """
            Then writing the page of the game "moth" should fail with:
                """
                <message>
                """

            Examples:
                | what                              | sentence                                    | message                                                                                           |
                | to change the game                | set angle to 1                              | hyway cannot write "set angle to 1" in a board, which only draws                                   |
                | a place that is no grid point     | draw moth at angle                          | hyway cannot draw at what is no grid point: "draw moth at angle"                                   |
                | a place that may be nothing       | draw lamp at lamp                           | hyway cannot draw at what is no grid point: "draw lamp at lamp"                                    |
                | a turn that is no direction       | draw moth at moth, turned to mood           | hyway cannot turn a picture to what is no direction: "draw moth at moth, turned to mood"           |
                | a sentence hyway does not know    | paint moth                                  | hyway cannot read this sentence yet: "paint moth"                                                 |
                | a name with a word in it          | draw moth {mood} at moth                    | hyway cannot name a picture by what is no number: "draw moth {mood} at moth"                      |
                | a move that says no time          | draw moth at moth, fading out               | hyway cannot move a picture on a page that does not say how long it takes with "moving": "draw moth at moth, fading out" |

        Scenario: a board refuses to tell sliding pictures apart by a word
            Given the hyway topic:
                """
                # Moth page

                ## Page

                    title: Moth
                    moving: 90 ms

                ## Board

                    Then draw moth at moth, sliding as mood
                """
            Then writing the page of the game "moth" should fail with:
                """
                hyway cannot tell sliding pictures apart by what is no number: "draw moth at moth, sliding as mood"
                """

        Scenario Outline: only a board draws, so an item in <language> does not
            Given the hyway topic:
                """
                # Moth flight

                ## fly (#)

                    Then draw moth at moth
                """
            Then writing the hyway item "fly" in <language> should fail with 'hyway cannot write "draw moth at moth" in "fly": only a board draws'

            Examples:
                | language   |
                | typescript |
                | rust       |
