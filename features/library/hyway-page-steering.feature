@typescript @rust
Feature: The hyway language's pages that are steered and pointed at

    A page may hand its game where the arrow keys point for as long as they are held, and the place
    on the board that the player points at with a mouse or a finger. Both are vectors.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Boat

            A boat on a lake.

            ## boat radius = 2

            ## width = 90

            ## options (*)

                speed: { type: count, default: 3 }

            ## status (|)

                moored: At the pier.
                afloat: On the water.

            ## boat state ($)

                options
                status
                heading: vector
                place: vector

            ## new boat (+)

                Where _options_
                Then set status to moored
                set heading to x -> 0, y -> 0
                set place to x -> 0, y -> 0

            ## steer (#)

                Where _way_ is *vector*
                Then set heading to way

            ## sail to (#)

                Where _place_ is *vector*
                Then set status to afloat

            ## Engine

                options: speed
                shows:
                    status
                    place
                does:
                    steer
                    sail to
                    restart: new boat
            """

    Scenario Outline: the page has <what>
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat
                <said>

            ## width = 40

            ## height = 20

            ## Board

                Then draw boat at x of place across, y of place down
            """
        When I write the page file "ui/page.ts" of the game "boat"
        Then the written text should hold:
            """
            <code>
            """

        Examples:
            | what                                  | said                                        | code                                                                                                    |
            | a place that is pointed at            | pointing: sail to                           | return { size: { width: WIDTH, height: HEIGHT }, sprites, point: (at) => { engine.sailTo(at); } };       |
            | pointing under a condition            | pointing: sail to when status is afloat     | sprites, point: (at) => { if (snapshot.status === "afloat") engine.sailTo(at); } };                     |
            | a scene that does something           | pointing: sail to                           | getScene: (snapshot) => getScene(snapshot, engine),                                                     |
            | the board's touches kept from swipes  | pointing: sail to                           | isBoardSwiped: true,                                                                                    |

    Scenario Outline: the arrows held <what>
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat
                keys:
                    <said>

            ## width = 40

            ## height = 20

            ## Board

                Then draw boat at x of place across, y of place down
            """
        When I write the page file "ui/page.ts" of the game "boat"
        Then the written text should hold:
            """
            <code>
            """

        Examples:
            | what                    | said                                      | code                                                                                                   |
            | steer                   | arrows held: steer                        | onHeldArrows: (held) => { engine.steer(held); },                                                       |
            | steer under a condition | arrows held: steer unless status is moored | onHeldArrows: (held, snapshot) => { if (snapshot.status !== "moored") engine.steer(held); },          |

    Scenario: a page uses the constants of its game, and its own in place of those named alike
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat

            ## width = 40

            ## height = 20

            ## Board

                Then draw boat at x of place across, y of place down, 2 * boat radius wide
            """
        When I write the page file "ui/page.ts" of the game "boat"
        Then the written text should hold:
            """
            import { BOAT_RADIUS } from "../typescript/src/index.ts";
            """
        And the written text should hold:
            """
            size: 2 * BOAT_RADIUS
            """
        And the written text should hold:
            """
            const WIDTH = 40;
            """

    Scenario: a page's own constant may hold a shape, made of its game's constants and its own
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat

            ## width = 40

            ## height = 20

            ## buoy = a vector with x -> width / 2, y -> boat radius

            ## Board

                Then draw boat at x of buoy across, y of buoy down, boat radius wide
            """
        When I write the page file "ui/page.ts" of the game "boat"
        Then the written text should hold:
            """
            const BUOY: Vector = { x: WIDTH / 2, y: BOAT_RADIUS };
            """
        And the written text should hold:
            """
            import type { Vector } from "hyway/core";
            """
        And the written text should hold:
            """
            at: { x: BUOY.x, y: BUOY.y }
            """

    Scenario: a page does not use the constants a topic keeps to itself
        Given the hyway topic:
            """
            # Boat sailing

            ## sail height = 6
            """
        And the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat

            ## width = 40

            ## height = 20

            ## Board

                Then draw boat at 0 across, 0 down, sail height wide
            """
        Then writing the page of the game "boat" should fail with:
            """
            hyway cannot find the name "sail height"
            """

    Scenario: the player points at the board through what covers it, but for its button
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat
                pointing: sail to
                overlay:
                    | status | text       |
                    | moored | Point away |

            ## width = 40

            ## height = 20

            ## Look

                page: white

            ## Board

                Then draw boat at x of place across, y of place down
            """
        When I write the page file "ui/styles.css" of the game "boat"
        Then the written text should hold:
            """
            .overlay { pointer-events: none; }
            .overlay button { pointer-events: auto; }
            """

    Scenario Outline: <what> is refused
        Given the hyway topic:
            """
            # Boat page

            ## Page

                title: Boat
                <said>
                keys:
                    <key>
                    <other>

            ## width = 40

            ## height = 20

            ## Board

                Then draw boat at x of place across, y of place down
            """
        Then writing the page of the game "boat" should fail with:
            """
            <message>
            """

        Examples:
            | what                                | said              | key                | other          | message                                               |
            | pointing at what takes no place     | pointing: restart | space: restart     | r: restart     | hyway cannot do "restart" there: it takes nothing      |
            | holding for what takes no vector    | help: Sail.       | arrows held: restart | r: restart   | hyway cannot do "restart" there: it takes nothing      |
            | the arrows pressed and held         | help: Sail.       | arrows held: steer | arrows: steer  | hyway cannot have "arrows" and "arrows held" as keys   |
            | the arrows held and one by one      | help: Sail.       | arrows held: steer | left: restart  | hyway cannot have "arrows held" and "left" as keys     |
