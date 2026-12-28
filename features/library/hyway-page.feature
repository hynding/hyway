@typescript
Feature: The hyway language's pages

    A page file says what a player sees and does (`## Page`) and what the board shows (`## Board`).

    Rule: A game's page file writes the page its game has

        Scenario Outline: Snake's <file> is written from its hyway files, whatever its layout
            Given the hyway game "games/snake/hyway/game.hyway" with every topic under "games/snake/hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the page file "<file>" of the game "snake"
            Then the file "games/snake/<file>" should be the written text, whatever its layout

            Examples:
                | file                          |
                | ui/dom-elements/typescript.ts |
                | ui/dom-elements/rust.ts       |
                | ui/dom-canvas/typescript.ts   |
                | ui/dom-canvas/rust.ts         |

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
                | an overlay by the status        | won: { url: "../svg/icon-trophy.svg", text: "You win!" },                                                                       |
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

                ## new moth (+)

                    Where _options_
                    Then set mood to calm
                    set moth to a grid point with x -> 0, y -> 0
                    set lamp to nothing
                    set angle to 0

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
                    does:
                        flap
                        turn
                        restart: new moth
                """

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
                | shows   | a word                          | Mood: mood                    | Angle: angle                   | hyway cannot show "Mood" on a page: it is no number                   |
                | shows   | what the engine does not show   | High: height above            | Angle: angle                   | hyway cannot find the name "height above"                             |
                | keys    | a key hyway has no name for     | hyper: flap                   | f: flap                        | hyway cannot find the key "hyper"                                     |
                | keys    | steering what takes no direction | arrows: flap                 | f: flap                        | hyway cannot do "flap" there: it takes nothing                        |
                | overlay | a table with other columns      | \| mood \| text \|            | \| calm \| Dark \|             | hyway cannot read "\| mood \| text \|" in a page                      |
                | overlay | a value that is no choice       | \| angle \| picture \| text \| | \| calm \| moth \| Dark \|    | hyway cannot find the choice "angle" to cover by                      |
                | overlay | a word the choice does not have | \| mood \| picture \| text \| | \| angry \| moth \| Dark \|    | hyway cannot find "angry" among the words of "mood"                   |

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
