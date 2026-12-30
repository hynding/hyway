@typescript @rust
Feature: The hyway language's pictures

    A game's `pictures.hyway` draws the pictures its pages show, a few words to a shape. Each is
    written as an SVG in the game's `ui/svg`.

    Rule: A game's pictures are written from its hyway files

        Scenario Outline: <picture> of <game>
            Given the hyway game "games/<game>/hyway/game.hyway" with every topic under "games/<game>/hyway"
            When I write the picture "<picture>"
            Then the written text should be the file "games/<game>/ui/svg/<picture>.svg"

            Examples:
                | game             | picture    |
                | snake            | snake-head |
                | 2048             | tile-1024  |
                | queue-sort       | item-7     |
                | runner           | player     |
                | match-tile-group | tile-2     |

    Rule: A picture is its size and the shapes drawn on it, the later over the earlier

        Scenario: a picture is written as an SVG that is only filled and lined where it says so
            Given the hyway topic:
                """
                # Pond pictures

                ## duck head (&)

                It looks to the right.

                    100 wide, 80 high
                    box at 4 across, 4 down, 92 wide, 72 high, 30 round, filled #4674e9
                    circle at 72 across, 30 down, 6 round, filled white, lined black, 2 thick
                """
            When I write the picture "duck-head"
            Then the written text should be:
                """
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="4" width="92" height="72" rx="30" fill="#4674e9"/>
                  <circle cx="72" cy="30" r="6" stroke-width="2" fill="#fff" stroke="#000"/>
                </svg>

                """

        Scenario Outline: <what>
            Given the hyway topic:
                """
                # Pond pictures

                ## pond (&)

                    100 wide, 100 high
                    <line>
                """
            When I write the picture "pond"
            Then the written text should hold:
                """
                <element>
                """

            Examples:
                | what                                 | line                                                         | element                                                                      |
                | a box has square corners             | box, 10 wide, 20 high, filled white                          | <rect width="10" height="20" stroke-linejoin="miter" fill="#fff"/>            |
                | an oval                              | oval at 5 across, 6 down, 8 wide, 4 high, filled white       | <ellipse cx="5" cy="6" rx="4" ry="2" fill="#fff"/>                           |
                | a line through points                | line from 1 2 to 3 4 to 5 6, lined white                     | <polyline points="1 2, 3 4, 5 6" stroke="#fff"/>                             |
                | a path, moved to its place           | path M0 0L9 9, 5 across, 7 down, lined white                 | <path d="M0 0L9 9" stroke="#fff" transform="translate(5 7)"/>                |
                | a path with holes                    | path M0 0L9 9Z, filled white, pierced                        | <path d="M0 0L9 9Z" fill="#fff" fill-rule="evenodd"/>                        |
                | words, with a comma in them          | text "Quack, & go" at 50 across, 40 down, 12 tall, bold      | font-size="12" font-weight="700">Quack, &amp; go</text>                      |
                | a box turns about its middle         | box at 10 across, 10 down, 20 wide, 40 high, turned 30       | stroke-linejoin="miter" transform="rotate(30 20 30)"/>                       |
                | a shape turns about a place          | circle at 1 across, 2 down, 3 round, turned -9 about 50 60   | <circle cx="1" cy="2" r="3" transform="rotate(-9 50 60)"/>                   |
                | a path is squashed                   | path M0 0L9 9, squashed to 0.5                               | <path d="M0 0L9 9" transform="scale(1 0.5)"/>                                |
                | a colour seen through                | circle, 3 round, filled white at 0.4                         | <circle cx="0" cy="0" r="3" fill="rgba(255, 255, 255, 0.4)"/>                |
                | dashes and a faded shape             | circle, 3 round, lined white, dashed 3 by 2, faded to 0.5    | stroke="#fff" stroke-dasharray="3 2" stroke-linecap="butt" opacity="0.5"/>   |
                | a shape again and again round a place | circle at 50 across, 5 down, 3 round, 4 times about 50 50   | <g transform="rotate(270 50 50)">                                            |
                | a blank the page fills in            | circle, 3 round, filled {feathers}                           | <circle cx="0" cy="0" r="3" fill="{feathers}"/>                              |
                | a colour said as a hue               | circle, 3 round, filled hsl({hue}, 60%, 50%)                 | fill="hsl({hue}, 60%, 50%)"/>                                                |

        Scenario Outline: colours <way>
            Given the hyway topic:
                """
                # Pond pictures

                ## pond (&)

                    100 wide, 100 high
                    circle, 9 round, filled <paint>
                """
            When I write the picture "pond"
            Then the written text should hold:
                """
                <definition>
                """

            Examples:
                | way                        | paint                                       | definition                                                                                                                                                                                                                              |
                | run into one another       | downwards from white to #123                | <linearGradient id="paint-1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#123"/></linearGradient>                                                                                      |
                | run through one in between | glossy from white through #abc to #123      | <radialGradient id="paint-1" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="0.5" stop-color="#abc"/><stop offset="1" stop-color="#123"/></radialGradient>                                                  |
                | take turns in stripes      | striped white and #123 every 8              | <pattern id="paint-1" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect x="0" width="8" height="16" fill="#fff"/><rect x="8" width="8" height="16" fill="#123"/></pattern>                       |

        Scenario: colours that run are said once for all that is painted with them
            Given the hyway topic:
                """
                # Pond pictures

                ## pond (&)

                    100 wide, 100 high
                    circle, 9 round, filled sideways from white to black
                    circle, 5 round, lined sideways from white to black
                """
            When I write the picture "pond"
            Then the written text should hold:
                """
                  </defs>
                  <circle cx="0" cy="0" r="9" fill="url(#paint-1)"/>
                  <circle cx="0" cy="0" r="5" stroke="url(#paint-1)"/>
                """

        Scenario: room around a picture lies outside its size
            Given the hyway topic:
                """
                # Pond pictures

                ## pond (&)

                    10 wide, 20 high, 0.5 around
                    box, 10 wide, 20 high, filled white
                """
            When I write the picture "pond"
            Then the written text should hold:
                """
                viewBox="-0.5 -0.5 11 21"
                """

    Rule: Nothing in a picture is said twice

        Scenario: a line is drawn once for each value, and an ink stands for how it is painted
            Given the hyway topic:
                """
                # Pond pictures

                ## Inks

                    reed: lined #386641, 3 thick

                ## reeds (&)

                    100 wide, 100 high
                    each _left_, _top_ in 10 40, 30 20
                        line from {left} {top} to {left} 100, reed
                """
            When I write the picture "reeds"
            Then the written text should hold:
                """
                  <polyline points="10 40, 10 100" stroke-width="3" stroke="#386641"/>
                  <polyline points="30 20, 30 100" stroke-width="3" stroke="#386641"/>
                """

        Scenario: a picture with no size is a part of others, and shapes together are said of once
            Given the hyway topic:
                """
                # Pond pictures

                ## duck (&)

                    100 wide, 100 high
                    beak at 80 across, 40 down, turned 10
                    together, faded to 0.5
                        circle, 3 round, filled white

                ## beak (&)

                    path M0 0L10 5L0 10Z, filled #ffb703
                """
            Then the pictures written should be "duck"
            When I write the picture "duck"
            Then the written text should hold:
                """
                  <g transform="translate(80 40) rotate(10)">
                    <path d="M0 0L10 5L0 10Z" fill="#ffb703"/>
                  </g>
                  <g opacity="0.5">
                    <circle cx="0" cy="0" r="3" fill="#fff"/>
                  </g>
                """

        Scenario: frames stand side by side, in a strip that says how large it is
            Given the hyway topic:
                """
                # Pond pictures

                ## duck (&)

                    40 wide, 30 high
                    frame
                        circle, 3 round, filled white
                    frame
                        circle, 5 round, filled white
                """
            When I write the picture "duck"
            Then the written text should be:
                """
                <svg xmlns="http://www.w3.org/2000/svg" width="80" height="30" viewBox="0 0 80 30" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <g>
                    <circle cx="0" cy="0" r="3" fill="#fff"/>
                  </g>
                  <g transform="translate(40 0)">
                    <circle cx="0" cy="0" r="5" fill="#fff"/>
                  </g>
                </svg>

                """

        Scenario: a family of pictures has a table with a row for each
            Given the hyway topic:
                """
                # Pond pictures

                ## egg {size} (&)

                    | size | shell |
                    | 2    | white |
                    | 4    | #ffc  |

                    10 wide, 10 high
                    text "{size}" at 5 across, 5 down, {size} tall, filled {shell}
                """
            Then the pictures written should be "egg-2,egg-4"
            When I write the picture "egg-4"
            Then the written text should hold:
                """
                font-size="4" fill="#ffc">4</text>
                """

        Scenario: icons are hyway's own, in the colours a game asks for
            Given the hyway topic:
                """
                # Pond pictures

                ## Icons

                    white: restart, new level
                    #edc22e: trophy
                """
            Then the pictures written should be "icon-restart,icon-new-level,icon-trophy"
            When I write the picture "icon-trophy"
            Then the written text should hold:
                """
                #edc22e
                """

    Rule: What cannot be drawn is refused by name

        Scenario Outline: <what>
            Given the hyway topic:
                """
                # Pond pictures

                ## pond (&)

                    100 wide, 100 high
                    <line>
                """
            Then writing the pictures should fail with:
                """
                <message>
                """

            Examples:
                | what                         | line                              | message                                             |
                | a shape that is none         | blob at 3 across                  | hyway cannot draw "blob at 3 across"                |
                | a circle of no size          | circle, filled white              | hyway cannot draw "circle, filled white"            |
                | a size its kind has not      | circle, 3 round, 4 wide           | hyway cannot draw "circle, 3 round, 4 wide"         |
                | a colour that is none        | circle, 3 round, filled lilac     | hyway cannot draw "circle, 3 round, filled lilac"   |
                | a phrase that means nothing  | circle, 3 round, wobbly           | hyway cannot draw "circle, 3 round, wobbly"         |
                | a picture drawn in itself    | pond at 3 across                  | hyway cannot draw "pond at 3 across"                |

        Scenario Outline: <what>
            Given the hyway topic:
                """
                # Pond pictures

                ## Icons

                    white: <icons>

                ## <name> (&)

                    100 wide, 100 high
                    <line>
                        <inner>
                """
            Then writing the pictures should fail with:
                """
                <message>
                """

            Examples:
                | what                                | icons   | name         | line                     | inner           | message                                                 |
                | an icon hyway does not have         | anchor  | pond         | together                 | box, 1 wide, 1 high | hyway has no icon "anchor"                          |
                | two pictures of one name            | restart | icon restart | together                 | box, 1 wide, 1 high | hyway cannot write ui/svg/icon-restart.svg from two pictures |
                | a name with a blank and no table    | restart | egg {size}   | together                 | box, 1 wide, 1 high | hyway cannot name the picture "egg {size}"          |
                | a shape that holds others           | restart | pond         | circle, 3 round          | box, 1 wide, 1 high | hyway cannot draw "circle, 3 round"                 |
                | a round with too few values         | restart | pond         | each _x_, _y_ in 1 2, 3  | circle, {x} round | hyway cannot give "3" to "_x_, _y_" in a picture      |
                | a shape beside frames               | restart | pond         | frame                    | blob            | hyway cannot draw "blob"                                |

    Rule: What a game's pictures are is no scenario of the game

        Scenario: pictures are left out of the feature
            Given the hyway topic:
                """
                # Pond pictures

                ## Icons

                    white: restart

                ## Inks

                    reed: lined #386641, 3 thick

                ## duck (&)

                It looks to the right.

                    100 wide, 100 high
                    circle, 3 round, filled white

                ## how it swims (%)

                    Scenario: swimming
                        When the duck swims
                        Then it is further on
                """
            When I write the feature of the hyway topic for "typescript,rust"
            Then the written text should be:
                """
                @typescript @rust
                Feature: Pond pictures

                    Scenario: swimming
                        When the duck swims
                        Then it is further on

                """
