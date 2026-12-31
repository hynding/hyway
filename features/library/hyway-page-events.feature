@typescript @rust
Feature: The hyway language's pages that show what happens in a game that goes on

    A game with a steady clock may tick several times before one frame, and does not stop for what
    its page shows. The page gets all that those ticks reported at once, keeps it until something
    else happens, and draws a picture once that stays until it has moved.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Bumper

            Bumps along.

            ## options (*)

                lives: { type: count, default: 3 }

            ## event (!)

                bump:
                    at: grid point
                fall: {}

            ## bumper state ($)

                options
                bumps: count

            ## new bumper (+)

                Where _options_
                Then set bumps to 0

            ## tick (#)

                Then add 1 to bumps
                emit bump with at -> a grid point with x -> 1, y -> 1

            ## fall down (#)

                Then set bumps to 0
                emit fall

            ## steer (#)

                Then add 1 to bumps

            ## Engine

                options: lives
                reports: events
                shows:
                    bumps
                does:
                    tick
                    fall down
                    steer
                    restart: new bumper
            """

    Rule: What the ticks before a frame report is shown together

        Background:
            Given the hyway topic:
                """
                # Bumper page

                ## Page

                    title: Bumper
                    message: heard
                    keys:
                        space: steer
                        enter: restart
                        escape: fall down
                    ticks: 50 each second

                ## heard (%)

                    Providing *text*
                    Then give "{length of events} events"

                ## width = 4

                ## height = 2

                ## Board

                    Then draw bumper at 0 across, 0 down
                    each _place_ in at of each bump in events
                        draw puff at place, once
                            rippling after 40 ms
                """

        Scenario Outline: <what>
            When I write the page file "ui/page.ts" of the game "bumper"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                                          | code                                                                                                      |
                | the ticks before a frame report as one        | tickTimes: (times) => { report(Array.from({ length: times }, () => engine.tick()).flat()); },             |
                | an action that reports takes the events place | { code: "Escape", press: () => { report(engine.fallDown()); } },                                          |
                | an action that never reports leaves them      | { code: "Space", press: () => { engine.steer(); } },                                                      |
                | another game clears them                      | { code: "Enter", press: () => { engine.restart(); report(); } },                                          |
                | they are the moment of the board              | return { size: { width: WIDTH, height: HEIGHT }, sprites, moment: snapshot.events };                      |
                | a picture that is drawn once                  | sprites.push({ url: "../svg/puff.svg", at: place, isOnce: true, motions: [{ kind: "rippling", after: 40 }] }); |

    Rule: The board takes what it needs for what a press there does

        Scenario Outline: a press that does "<action>"
            Given the hyway topic:
                """
                # Bumper page

                ## Page

                    title: Bumper
                    ticks: 50 each second

                ## width = 4

                ## height = 2

                ## Board

                    Then draw bumper at length of events across, 0 down
                        pressed: <action>
                """
            When I write the page file "ui/page.ts" of the game "bumper"
            Then the written text should hold:
                """
                function getScene(snapshot: View, <taken>): BoardScene {
                """
            And the written text should hold:
                """
                getScene: (snapshot) => getScene(snapshot, <given>),
                """

            Examples:
                | action    | taken                          | given          |
                | steer     | engine: Engine                 | engine         |
                | fall down | engine: Engine, report: Report | engine, report |
                | restart   | engine: Engine, report: Report | engine, report |

    Rule: A page whose clock waits, or that reads no events, ticks one by one

        Scenario Outline: a clock <pace> on a page that says "<heard>"
            Given the hyway topic:
                """
                # Bumper page

                ## Page

                    title: Bumper
                    message: heard
                    ticks: <pace>

                ## heard (%)

                    Providing *text*
                    Then give "<heard>"

                ## width = 4

                ## height = 2

                ## Board

                    Then draw bumper at 0 across, 0 down
                """
            When I write the page file "ui/page.ts" of the game "bumper"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | pace           | heard                     | code                                       |
                | every 20       | {length of events} events | tick: () => { report(engine.tick()); },    |
                | 50 each second | {bumps} bumps             | tick: () => { engine.tick(); },            |

    Rule: What is drawn once must go by itself

        Scenario Outline: <what> is refused
            Given the hyway topic:
                """
                # Bumper page

                ## Page

                    title: Bumper
                    message: heard
                    moving: 90 ms

                ## heard (%)

                    Providing *text*
                    Then give "<heard>"

                ## width = 4

                ## height = 2

                ## Board

                    Then draw puff at 0 across, 0 down, once
                        <first>
                        <second>
                """
            Then writing the page of the game "bumper" should fail with:
                """
                <message of failure>
                """

            Examples:
                | what                        | heard                     | first     | second         | message of failure                                                                                                                                                   |
                | a page that reads no events  | {bumps} bumps             | centred   | rippling       | hyway cannot draw a picture once on a page that reads no events: "draw puff at 0 across, 0 down, once"                                                                |
                | a picture that stays still   | {length of events} events | centred   | faded to 0.5   | hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: "draw puff at 0 across, 0 down, once" |
                | a motion that never ends     | {length of events} events | centred   | breathing      | hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: "draw puff at 0 across, 0 down, once" |
                | a picture that is pressed    | {length of events} events | rippling  | pressed: steer | hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: "draw puff at 0 across, 0 down, once" |
                | a picture that pops in too   | {length of events} events | rippling  | popping in     | hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: "draw puff at 0 across, 0 down, once" |
