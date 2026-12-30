@typescript @rust
Feature: The hyway language's pages that play an outcome back

    A game may work an action out at once while its page plays the events back one by one. Such a page
    has a state of its own, "## view ($)", and options of its own, "## options (*)", which the game
    knows nothing of. Its pictures say in words how they move.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Cards

            Cards to turn.

            ## most cards = 9

            ## options (*)

                cards: { type: count, default: 5 }
                lives: { type: count or nothing, default: 3 }
                sides: { type: list of side, default: left }
                blasting: { type: yes or no, default: no }
                blast: { type: count, default: 2 }

            ## side (|)

                left: West.
                right: East.

            ## ending (|)

                won: All turned.
                lost: No lives left.

            ## event (!)

                turn:
                    at: grid point
                    card: count
                over: {}

            ## cards state ($)

                options
                score: count
                table: list of count
                ending: ending or nothing

            ## new cards (+)

                Where _options_
                Then set score to 0
                set table to no counts
                set ending to nothing

            ## turn (#)

                Where _at_ is *grid point*
                Then set score to score + 1
                emit turn with at, card -> 1

            ## faces (%)

                Where _cards_ is *count*
                Providing *count*
                Then give cards * 2

            ## Engine

                options: cards, lives, sides, blasting, blast
                reports: events
                shows:
                    score
                    table
                    ending
                    cards
                does:
                    turn
                    restart: new cards
            """
        And the hyway topic:
            """
            # Cards page

            ## Page

                title: Cards
                shows:
                    Score: score seen
                buttons:
                    restart: restart
                keys:
                    arrows: steer
                    space: let go
                steps: see each event
                margin: 1
                address: settings
                overlay:
                    | ending | text | button         |
                    | won    | Over | Again: restart |
                settings:
                    Table:
                        Cards: cards, from 1 to most cards
                        Lives: lives, from 1 to 9, or No end
                    Deal from: sides
                    Blast {faces of cards} faces: blasting
                    Reach: blast, from 1 to faces of cards, shown when blasting
                    Show the backs: show backs

            ## options (*)

                show backs: { type: yes or no, default: yes }

            ## view ($)

            What the player has seen.

                score seen: count
                picked: grid point or nothing
                over seen: { type: yes or no, about: Whether the last card was seen. }

            ## new view (+)

                Then set score seen to score
                set picked to nothing
                set over seen to no

            ## see (#)

            Takes in an event once it has played out.

                Then each _card_ in card of each turn in events
                    add card to score seen
                let _end_ be first over in events
                set over seen to yes when end is not nothing

            ## tap (#)

                Where _spot_ is *grid point*
                Then let _before_ be picked
                set picked to spot
                when before is not nothing
                    do pick with before
                    stop when before is spot
                    do turn with before

            ## pick (#)

                Where _spot_ is *grid point*
                Then set picked to spot

            ## pull (#)

                Where _spot_ is *grid point*
                And _direction_
                Then set picked to stepped point of spot, direction

            ## steer (#)

                Where _direction_
                Then let _start_ be picked
                do pull with start, direction when start is not nothing

            ## let go (#)

                Then set picked to nothing

            ## most shown (%)

                Where _hand_ is list of *count*
                Providing list of *count*
                Then give 1 followed by no counts when hand is empty
                give hand

            ## width = 4

            ## height = 3

            ## Board

                Then let _spot_ be a grid point with x -> 1, y -> 2
                draw card at spot, 0.8 wide
                    centred
                    pressed: tap with spot
                    swiped: pull with spot
                    faded to 0.5
                    falling from picked after 40 ms when picked is not nothing
                    fading in when dealing
                    breathing
                draw back at 0.5 across, 1.5 down when show backs
            """

    Rule: The page keeps a state of its own beside the game

        Scenario Outline: the page has <what>
            When I write the page file "ui/page.ts" of the game "cards"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                                          | code                                                                                                                           |
                | options that the game knows nothing of        | const DEFAULT_VIEW_OPTIONS: ViewOptions = {                                                                                    |
                | the page's fields beside the game's           | interface View extends Snapshot, Playing, ViewOptions {                                                                        |
                | a field with what it is for                   | /** Whether the last card was seen. */                                                                                         |
                | what starts its state                         | function newView(engine: Engine, options: ViewOptions): View {                                                                 |
                | the game's own function on the page           | import { DEFAULT_OPTIONS, getFaces, type Event, type Options } from "../typescript/src/index.ts";                              |
                | a type of the library, taken from there       | import type { Direction, GridPoint } from "hyway/core";                                                                        |
                | one event played after another                | const playNext = (state: View): View => ({ ...see(state), ...getPlaying(state.waiting) });                                     |
                | one step for each of an event's values        | for (const card of snapshot.events.flatMap((event) => (event.type === "turn" ? [event.card] : []))) {                          |
                | a name that is there within its condition     | if (isSameGridPoint(before, spot)) return snapshot;                                                                            |
                | a transition that takes a direction           | function pull(state: View, spot: GridPoint, direction: Direction): View {                                                      |
                | lists that it only reads                      | function getMostShown(hand: readonly number[]): readonly number[] {                                                            |
                | a list of one item                            | if (hand.length === 0) return [1];                                                                                             |
                | an overlay once everything has played out     | if (snapshot.isPlaying) return null;                                                                                           |
                | an overlay by what may be nothing             | case null:                                                                                                                     |
                | a button that does the page's own             | "restart": () => { change(restart); },                                                                                         |
                | a key that does the page's own                | { code: "Space", press: () => { change(letGo); } },                                                                            |
                | arrows that do the page's own                 | onDirection: (direction) => { change((snapshot) => steer(snapshot, direction)); },                                             |
                | a picture that hears swipes                   | swipe: (direction) => { change((snapshot) => pull(snapshot, spot, direction)); }                                               |
                | cells around the board, and a moment          | return { size: { width: WIDTH, height: HEIGHT }, margin: 1, sprites, moment: snapshot.events };                                |

        Scenario: what the game reports is played, and what is done meanwhile is not
            When I write the page file "ui/page.ts" of the game "cards"
            Then the written text should hold:
                """
                function turn(state: View, at: GridPoint): View {
                if (state.isPlaying) return state;
                const events = state.engine.turn(at);
                return { ...state, ...state.engine.snapshot(), ...getPlaying(events) };
                }
                """
            And the written text should hold:
                """
                steps: {
                isPlaying: (snapshot) => snapshot.isPlaying,
                next: () => { change(playNext); },
                },
                """

        Scenario: a picture says how it moves by itself, the first motion that is so
            When I write the page file "ui/page.ts" of the game "cards"
            Then the written text should hold:
                """
                size: 0.8, isInCell: true, opacity: 0.5, motions: [(snapshot.picked !== null) && { kind: "falling", from: snapshot.picked, after: 40 }, (snapshot.dealing) && { kind: "fadingIn" }, { kind: "breathing" }],
                """

    Rule: Settings ask for every kind of option, the page's own included

        Scenario: each is read as what it is
            When I write the page file "ui/page.ts" of the game "cards"
            Then the written text should hold:
                """
                const readSettings = (form: SettingsForm): Options & ViewOptions => ({
                cards: form.getNumber("cards"),
                lives: form.findNumber("lives"),
                sides: form.getTicked("sides", ["left", "right"]),
                blasting: form.isTicked("blasting"),
                blast: form.getNumber("blast"),
                showBacks: form.isTicked("showBacks"),
                });
                """
            And the written text should hold:
                """
                settings: {
                apply: (form) => {
                const settings = readSettings(form);
                view = newView(createEngine(settings), settings);
                },
                rows: {
                blasting: (form) => {
                const settings = readSettings(form);
                return { label: `Blast ${getFaces(settings.cards)} faces`, };
                },
                blast: (form) => {
                const settings = readSettings(form);
                return { isShown: settings.blasting, max: getFaces(settings.cards), };
                },
                },
                isInAddress: true,
                },
                """

        Scenario: they stand in groups under their headings
            When I write the page file "ui/dom-elements/index.html" of the game "cards"
            Then the written text should hold:
                """
                <form id="settings" class="settings" aria-label="New game">
                <fieldset>
                <legend>Table</legend>
                <label><span>Cards</span> <input type="number" name="cards" min="1" max="9" value="5" required /></label>
                <label><span>Lives</span> <input type="number" name="lives" min="1" max="9" value="3" required /></label>
                <label class="check"><input type="checkbox" name="lives" value="none" /> <span>No end</span></label>
                </fieldset>
                <fieldset>
                <legend>Deal from</legend>
                <label class="check"><input type="checkbox" name="sides" value="left" checked /> <span>Left</span></label>
                <label class="check"><input type="checkbox" name="sides" value="right" /> <span>Right</span></label>
                </fieldset>
                <label class="check"><input type="checkbox" name="blasting" /> <span>Blast  faces</span></label>
                <label><span>Reach</span> <input type="number" name="blast" min="1" value="2" required /></label>
                <label class="check"><input type="checkbox" name="showBacks" checked /> <span>Show the backs</span></label>
                <p id="settings-problem" class="problem" role="alert"></p>
                <button type="submit">New game</button>
                </form>
                """

    Rule: What such a page cannot do is refused

        Scenario Outline: <what> is refused
            Given the hyway topic:
                """
                # Cards page

                ## Page

                    title: Cards
                    <first>
                    <second>

                ## <state>

                    seen: count
                    picked: grid point or nothing

                ## new view (+)

                    Then set seen to score
                    <start>

                ## see (#)

                    Then set <changed> to 1

                ## width = 4

                ## height = 3

                ## Board

                    Then draw card at 0 across, 0 down
                        <ending>
                """
            Then writing the page of the game "cards" should fail with:
                """
                <message>
                """

            Examples:
                | what                          | first                 | second             | state    | start                 | changed | ending                  | message                                                                                                       |
                | a state that nothing steps    | help: Turn.           | margin: 1          | view ($) | set picked to nothing | seen    | centred                 | hyway cannot play out a page that has no "steps" to say what takes in                                         |
                | a step that is no transition  | steps: look each event | margin: 1         | view ($) | set picked to nothing | seen    | centred                 | hyway cannot find a transition "look" of the page that takes nothing                                          |
                | a clock beside a state        | steps: see each event | ticks: 9 each second | view ($) | set picked to nothing | seen  | centred                 | hyway cannot have ticks on a page with a state of its own yet                                                 |
                | a field that nothing sets     | steps: see each event | margin: 1          | view ($) | set seen to 0         | seen    | centred                 | hyway cannot write "new view": it does not set "picked"                                                       |
                | a start that does more        | steps: see each event | margin: 1          | view ($) | do see                | seen    | centred                 | hyway cannot write "do see" in "new view" of a page, which only sets its fields                               |
                | a change of what is the game's | steps: see each event | margin: 1         | view ($) | set picked to nothing | score   | centred                 | hyway cannot change "score" in "see": it is not the page's own                                                |
                | a fall from what is no place  | steps: see each event | margin: 1          | view ($) | set picked to nothing | seen    | falling from score      | hyway cannot have a picture falling from what is no grid point: "draw card at 0 across, 0 down"               |

        Scenario: steps on a page with no state are refused
            Given the hyway topic:
                """
                # Cards page

                ## Page

                    title: Cards
                    steps: see each event

                ## width = 4

                ## height = 3

                ## Board

                    Then draw card at 0 across, 0 down
                """
            Then writing the page of the game "cards" should fail with:
                """
                hyway cannot do "see" on a page with no state of its own
                """

        Scenario Outline: a setting of <what> is refused
            Given the hyway topic:
                """
                # Cards page

                ## Page

                    title: Cards
                    settings:
                        <setting>

                ## width = 4

                ## height = 3

                ## Board

                    Then draw card at 0 across, 0 down
                """
            Then writing the page of the game "cards" should fail with:
                """
                hyway cannot ask for <message>
                """

            Examples:
                | what                             | setting                                       | message                                                                   |
                | a box with numbers               | Blast: blasting, from 1 to 2                  | "blasting" on a page: it is no number                                     |
                | what may be nothing without that | Lives: lives, from 1 to 9                     | "lives" on a page: it does not say "or No"                                |
                | words that come and go           | Sides: sides, shown when blasting             | "sides" on a page: it is more than one row to show or not                 |
