@typescript @rust
Feature: Mistakes in hyway files that a build refuses

    An event, a picture or a step is named in one place and used in others. One that is used and
    is not there is said by name when the game is written, not found out when it is played.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Kite

            A kite on a line.

            ## options (*)

                width: { type: count, default: 3 }
                height: { type: count, default: 9 }

            ## wind (|)

                calm: None.
                strong: Too much.

            ## event (!)

                climb:
                    altitude: count
                    by: count
                snap: {}

            ## kite state ($)

                options
                wind
                kite: grid point
                altitude: count

            ## new kite (+)

                Where _options_
                Then set wind to calm
                set kite to a grid point with x -> 0, y -> 0
                set altitude to 0

            ## Engine

                options: width, height
                reports: events
                shows:
                    wind
                    kite
                    altitude
                    width
                    height
                does:
                    climb
                    restart: new kite
            """

    Rule: An event that is emitted is one of the game's, with all it carries

        Scenario Outline: <what>, in <language>
            Given the hyway topic:
                """
                # Kite climbing

                ## climb (#)

                    Then set altitude to altitude + 1
                    <sentence>
                """
            Then writing the hyway item "climb" in <language> should fail with '<message>'

            Examples:
                | what                          | language   | sentence                             | message                                                                             |
                | an event that is not there    | typescript | emit clim with altitude, by -> 1       | hyway cannot find the event "clim"                                                  |
                | an event that is not there    | rust       | emit clim with altitude, by -> 1       | hyway cannot find the event "clim"                                                  |
                | a field it does not carry     | typescript | emit climb with altitude, buy -> 1     | hyway cannot find the field "buy" of the event "climb"                              |
                | a field it does not carry     | rust       | emit climb with altitude, buy -> 1     | hyway cannot find the field "buy" of the event "climb"                              |
                | a field of one with none      | typescript | emit snap with altitude                | hyway cannot find the field "altitude" of the event "snap"                            |
                | a field of one with none      | rust       | emit snap with altitude                | hyway cannot find the field "altitude" of the event "snap"                            |
                | a field that is left out      | typescript | emit climb with altitude               | hyway cannot write "emit climb with altitude": the event carries "by" too       |
                | a field that is left out      | rust       | emit climb with altitude               | hyway cannot write "emit climb with altitude": the event carries "by" too       |

        Scenario Outline: <what> that a page reads
            Given the hyway topic:
                """
                # Kite climbing

                ## climb (#)

                    Then set altitude to altitude + 1
                    emit climb with altitude, by -> 1
                """
            And the game's other topic:
                """
                # Kite page

                ## Page

                    title: Kite
                    message: news

                ## news (%)

                    Providing *text*
                    Then let _found_ be <value>
                    give "{altitude}"

                ## Board

                    Then draw kite at kite
                """
            Then writing the page of the game "kite" should fail with:
                """
                <message>
                """

            Examples:
                | what                                  | value                                  | message                                                |
                | the first event of a kind not there   | first clim in events | hyway cannot find the event "clim"                  |
                | what is carried by a kind not there   | by of each clim in events              | hyway cannot find the event "clim"                     |
                | a field no event of the kind carries  | buy of each climb in events            | hyway cannot find the field "buy" of the event "climb" |

    Rule: A picture that a page shows is one the game draws, when it draws its own

        Background:
            Given the hyway topic:
                """
                # Kite climbing

                ## climb (#)

                    Then set altitude to altitude + 1
                    emit climb with altitude, by -> 1
                """
            And the game's other topic:
                """
                # Kite pictures

                ## Icons

                    white: restart, play

                ## kite (&)

                    100 wide, 100 high
                    box at 0 across, 0 down, 100 wide, 100 high, filled red

                ## bow (&)

                    box at 0 across, 0 down, 100 wide, 100 high, filled red

                ## cloud {number} (&)

                    | number | side |
                    | 1      | 10   |
                    | 12     | 20   |

                    100 wide, 100 high
                    box at 0 across, 0 down, {side} wide, {side} high, filled white
                """

        Scenario: every picture the page shows is there
            Given the game's other topic:
                """
                # Kite page

                ## Page

                    title: Kite
                    buttons:
                        restart: restart, shown as icon play when wind is calm
                    overlay:
                        | wind   | picture   | text |
                        | calm   | icon play | Wait |
                        | strong |           | Hold |

                ## Board

                    Then draw kite at kite
                    draw cloud 12 at kite
                    draw cloud {altitude} at kite when altitude > 0
                """
            When I write the page file "ui/page.ts" of the game "kite"
            Then the written text should hold:
                """
                url: "../svg/cloud-12.svg"
                """

        Scenario Outline: <what>
            Given the game's other topic:
                """
                # Kite page

                ## Page

                    title: Kite
                    buttons:
                        <button>
                    overlay:
                        | wind | picture   | text |
                        | calm | <overlay> | Wait |

                ## Board

                    Then draw kite at kite
                    draw <drawn> at kite
                """
            Then writing the page of the game "kite" should fail with:
                """
                hyway cannot find <missing>
                """

            Examples:
                | what                                   | button                                                 | overlay   | drawn            | missing                                                   |
                | a picture on the board                 | restart: restart                                       | icon play | kit              | the picture "kit"                                         |
                | one that is only a part of others      | restart: restart                                       | icon play | bow              | the picture "bow"                                         |
                | one of a family that has no such row   | restart: restart                                       | icon play | cloud 2          | the picture "cloud 2"                                     |
                | one with a number, of no family        | restart: restart                                       | icon play | clod {altitude}    | a picture that "draw clod {altitude} at kite" can draw      |
                | the icon of a button                   | climb: climb                                           | icon play | kite             | the picture "icon climb" of the button "climb"            |
                | what a button has instead              | restart: restart, shown as icon stop when wind is calm | icon play | kite             | the picture "icon stop"                                   |
                | the picture of an overlay              | restart: restart                                       | icon stop | kite             | the picture "icon stop"                                   |

        Scenario Outline: <what> that is not there
            Given the game's other topic:
                """
                # Kite page

                ## Page

                    title: Kite
                    overlay:
                        | wind | text |
                        | calm | Wait |
                    guide:
                        | picture | key | text  |
                        | <card>  | Up  | Climb |

                ## Board

                    Then draw kite at kite

                ## Pictures

                    <sized>: 1 wide, 1 high
                """
            Then writing the page of the game "kite" should fail with:
                """
                hyway cannot find the picture "kit"
                """

            Examples:
                | what                          | card | sized |
                | the picture of a guide's card | kit  | kite  |
                | a picture that has a size     | kite | kit   |
