@typescript
Feature: The hyway language's looks of pages

    A page file's `## Look` says what the parts of the page look like, in a few words each. What
    every page with such parts looks like need not be said, and comes first in the styles.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Bell

            A bell to ring.

            ## options (*)

                rings: { type: count, default: 3 }

            ## status (|)

                playing: It rings.
                worn out: It is quiet.

            ## bell state ($)

                options
                status
                rung: count

            ## new bell (+)

                Where _options_
                Then set status to playing
                set rung to 0

            ## ring (#)

                Then add 1 to rung

            ## Engine

                options: rings
                shows:
                    status
                    rung
                    rings
                does:
                    ring
                    restart: new bell
            """

    Rule: A look says of each part of the page what is its own

        Background:
            Given the hyway topic:
                """
                # Bell page

                ## Page

                    title: Bell
                    shows:
                        Rung: rung
                        Rings: rings
                    buttons:
                        restart: restart
                    help: Press space.
                    keys:
                        space: ring

                ## width = 3

                ## height = 2

                ## Look

                    colours:
                        night: #10152a
                        old gold: #ffb224
                    page: white on from #345 to night, in Trebuchet MS, at most 560 wide
                    title: old gold, 28 tall
                    numbers: capitals, spaced, 8 by 12 inside
                    values: under their labels
                    buttons: on old gold at 0.25, lined night, 8 round
                    buttons when hovered: on black at .5
                    board: on night, shaded
                    board when status is worn out: ringed #f00

                ## Board

                    Then draw bell at 0 across, 0 down
                """
            When I write the page file "ui/styles.css" of the game "bell"

        Scenario: named colours stand first and are used by name
            Then the written text should hold:
                """
                :root { --night: #10152a; --old-gold: #ffb224; }
                """
            And the written text should hold:
                """
                h1 { color: var(--old-gold); font-size: 28px; }
                """

        Scenario: the page is its background, and how wide the column of its parts may be
            Then the written text should hold:
                """
                body { color: #fff; background: radial-gradient(circle at 50% 0%, #345, var(--night) 70%); font-family: "Trebuchet MS", Helvetica, Arial, sans-serif; }
                .game { max-width: 560px; }
                """

        Scenario: numbers, buttons and the board say how they look, always or in a state
            Then the written text should hold:
                """
                .score { text-transform: uppercase; letter-spacing: 0.05em; padding: 8px 12px; }
                .score b { display: block; margin-left: 0; }
                header button { background: rgba(255, 178, 36, 0.25); border: 1px solid var(--night); border-radius: 8px; }
                header button:hover { background: rgba(0, 0, 0, .5); }
                .stage { background: var(--night); box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45); }
                .stage[data-status="wornOut"] { box-shadow: 0 0 0 3px #f00; }
                """

        Scenario: only what the page has gets the styles every such part has
            Then the written text should hold:
                """
                header button img { display: block; width: 22px; height: 22px; }
                .help { font-size: 13px; opacity: 0.8; }
                """

    Rule: A look says how the parts lie, when not one under the other

        Scenario Outline: <layout>
            Given the hyway topic:
                """
                # Bell page

                ## Page

                    title: Bell
                    shows:
                        Rung: rung
                        Rings: rings
                    buttons:
                        restart: restart

                ## width = 3

                ## height = 2

                ## Look

                    layout: <layout>
                    page: white

                ## Board

                    Then draw bell at 0 across, 0 down
                """
            When I write the page file "ui/styles.css" of the game "bell"
            Then the written text should hold:
                """
                <styles>
                """

            Examples:
                | layout                    | styles                                                                                |
                | numbers under the title   | .score { order: 2; flex: 1; text-align: center; }                                     |
                | settings beside the board | .settings legend { padding: 0 5px; }                                                  |
                | over the board            | grid-template-columns: auto auto 1fr auto;                                            |
                | over the board            | .score:nth-of-type(2) { grid-column: 2; }\n.engine { grid-column: 3; }\nheader button:nth-of-type(1) { grid-column: 4; } |

    Rule: What a look cannot say is refused by name

        Scenario Outline: <what>
            Given the hyway topic:
                """
                # Bell page

                ## Page

                    title: Bell

                ## width = 3

                ## height = 2

                ## Look

                    <line>

                ## Board

                    Then draw bell at 0 across, 0 down
                """
            Then writing the page of the game "bell" should fail with:
                """
                <message>
                """

            Examples:
                | what                              | line                              | message                                                              |
                | a part no page has                | footer: white                     | hyway cannot find "footer" in a page's look                          |
                | a state that is none              | buttons when tired: white         | hyway cannot tell when "buttons" is "tired" in a page's look         |
                | a status of what is not the board | title when status is won: white   | hyway cannot tell when "title" is "status is won" in a page's look   |
                | a layout that is none             | layout: upside down               | hyway cannot lay a page out with "upside down"                       |
                | a phrase that says nothing        | title: 28 tall, lovely            | hyway cannot read "lovely" in a look                                 |
                | a colour with no name             | title: on lilac                   | hyway cannot read "on lilac" in a look                               |
                | a line of no colour               | title: lined lilac                | hyway cannot read "lined lilac" in a look                            |
                | a run into no colour              | page: on from white to lilac      | hyway cannot read "on from white to lilac" in a look                 |
                | a part that says nothing          | title:                            | hyway cannot read "title:" in a page                                 |
                | a named colour that is none       | colours: { night: dark }          | hyway cannot read "colours: { night: dark }" in a page               |

        Scenario: a name for what is no colour
            Given the hyway topic:
                """
                # Bell page

                ## Page

                    title: Bell

                ## width = 3

                ## height = 2

                ## Look

                    colours:
                        night: dark

                ## Board

                    Then draw bell at 0 across, 0 down
                """
            Then writing the page of the game "bell" should fail with:
                """
                hyway cannot read the colour "night: dark"
                """

    @rust
    Rule: What a page draws and how it looks is no scenario of the game

        Scenario: a page's sections are left out of the feature
            Given the hyway topic:
                """
                # Bell page

                ## Page

                    title: Bell

                ## Pictures

                    bell: 2 wide, 2 high

                ## Look

                    page: white

                ## Board

                    Then draw bell at 0 across, 0 down

                ## how it rings (%)

                    Scenario: ringing
                        When the bell rings
                        Then it was rung once
                """
            When I write the feature of the hyway topic for "typescript,rust"
            Then the written text should be:
                """
                @typescript @rust
                Feature: Bell page

                    Scenario: ringing
                        When the bell rings
                        Then it was rung once

                """
