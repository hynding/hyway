@typescript @rust
Feature: Formatting hyway files

    There is one way to write a hyway file. `hyway format` writes today's words for the earlier
    ones that are still accepted, puts each block in its place and lays it out. What it does not
    know it keeps, and a file it has formatted stays as it is.

    Rule: Earlier words become the ones that took their place

        Scenario: An item's inputs, output and logic
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                # Lamp glowing

                ## dim (private transition)

                Turns the lamp down.

                    Given _amount_ is count
                    And _status_ is *status*
                    Gives boolean
                    How
                    Let _next_ be level - amount
                    And give no when next < 0
                    And When next is 0
                        And Emit go out with at: next, why: "a: b"
                    Set level to next
                    give yes
                """
            Then the formatted hyway should be:
                """
                # Lamp glowing

                ## dim (~#)

                Turns the lamp down.

                    Where _amount_ is *count*
                    And _status_
                    Providing yes or no
                    Then let _next_ be level - amount
                    give no when next < 0
                    when next is 0
                        emit go out with at -> next, why -> "a: b"
                    set level to next
                    give yes
                """

        Scenario: Sentences indented under their head, and pairs on lines of their own
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                ## glow (t)

                    How
                        emit glow with:
                            at:
                                x: 1
                                y -> 2
                            level
                        set spot to a grid point with x: 1, y: 2
                """
            Then the formatted hyway should be:
                """
                ## glow (#)

                    Then emit glow with:
                        at ->
                            x -> 1
                            y -> 2
                        level
                    set spot to a grid point with x -> 1, y -> 2
                """

        Scenario Outline: The kind of an item is its symbol
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                ## glow (<kind>)
                """
            Then the formatted hyway should be:
                """
                ## glow (<symbol>)
                """

            Examples:
                | kind               | symbol |
                | function           | %      |
                | fn                 | %      |
                | private f          | ~%     |
                | predicate          | ?      |
                | ~ trans            | ~#     |
                | creation           | +      |
                | type               | @      |
                | choice             | \|     |
                | options            | *      |
                | state              | $      |
                | events             | !      |
                | ~#                 | ~#     |
                | as seen from above | as seen from above |

        Scenario: A constant's value moves to its heading
            When I format the hyway file "games/lamp/hyway/game.hyway":
                """
                ## coin value (constant)

                What a coin is worth.

                    Value: 5

                ## edges = list of edge

                    | side |
                    | top  |
                """
            Then the formatted hyway should be:
                """
                ## coin value = 5

                What a coin is worth.

                ## edges = list of *edge*

                    | side |
                    | top  |
                """

        Scenario: A label that the heading says already is left out
            When I format the hyway file "games/lamp/hyway/game.hyway":
                """
                ## options (*)

                    Fields:
                        level: count

                ## status (|)

                    Choices:
                        on: It glows.

                ## Layout

                    Layout:
                        topics: glowing

                ## Sentences

                    Sentences
                        Given the lamp is on
                            Do glow
                """
            Then the formatted hyway should be:
                """
                ## options (*)

                    level: count

                ## status (|)

                    on: It glows.

                ## Layout

                    topics: glowing

                ## Steps

                    Given the lamp is on
                        do glow
                """

        Scenario: A wrapping keeps the label of its steps
            When I format the hyway file "languages/hyway/core/lamps/glow.hyway":
                """
                # glow (%)

                    Sentences
                        When it glows at _places_
                            where _places_ is list of grid point written "x,y"
                            let _path_ be open path of places
                                where _place_ is open when level > 0
                """
            Then the formatted hyway should be:
                """
                # glow (%)

                    Steps
                        When it glows at _places_
                            where _places_ is list of *grid point* written "x,y"
                            let _path_ be open path of places
                                where _place_ is open when level > 0
                """

    Rule: Types carry their stars, but for a yes or no that is given

        Scenario Outline: The type of an input
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                ## glow (%)

                    Where _place_ is <written>
                """
            Then the formatted hyway should be:
                """
                ## glow (%)

                    Where _place_ is <formatted>
                """

            Examples:
                | written                                      | formatted                                        |
                | *grid point or nothing*                      | *grid point* or nothing                          |
                | list of list of <item>                       | list of list of <item>                           |
                | rule of grid point, <item> giving yes or no  | rule of *grid point*, <item> giving yes or no    |
                | rule giving <item> or nothing                | rule giving <item> or nothing                    |
                | boolean by default no                        | *yes or no* by default no                        |
                | no                                           | no                                               |
                | 12                                           | 12                                               |
                | something (else)                             | something (else)                                 |

    Rule: Blocks stand in one order

        Scenario: An item's lines and blocks
            When I format the hyway file "languages/hyway/core/lamps/glow.hyway":
                """
                # glow (%)

                    @typescript
                    Scenario: It glows
                        When it glows

                    Wraps
                        In rust, glow from hyway_core::lamps

                    Providing *count*
                    But refuses when level < 0 with "too dark"
                    But refuses when level > 9 with "too bright"
                    Where _level_ is *integer*

                    Where _random_
                """
            Then the formatted hyway should be:
                """
                # glow (%)

                    Where _level_ is *integer*
                    And _random_
                    Providing *count*
                    But refuses when level < 0 with "too dark"
                    And when level > 9 with "too bright"

                    Wraps
                        In rust, glow from hyway_core::lamps

                    @typescript
                    Scenario: It glows
                        When it glows
                """

        Scenario: A file's items come before its layout, engine, steps, scenarios and notes
            When I format the hyway file "games/lamp/hyway/game.hyway":
                """
                # Lamp

                ## Notes

                ## Steps

                ## Engine

                ## Layout

                ## Scenarios

                ## options (*)
                """
            Then the formatted hyway should be:
                """
                # Lamp

                ## options (*)

                ## Layout

                ## Engine

                ## Steps

                ## Scenarios

                ## Notes
                """

    Rule: A field has the layout its length calls for

        Scenario: Fields and choice words
            When I format the hyway file "games/lamp/hyway/game.hyway":
                """
                ## options (*)

                    status: status
                    is on: boolean
                    level:
                        type: count
                        default: 2
                    places: { type: list of spot, about: "Where it stands, by day." }
                    glow: { type: number, about: How bright it is when nobody has touched it for a while. }

                ## event (!)

                    blink:
                        level: level
                        times:
                            type: count
                            rust: u32
                    stop: {}

                ## status (|)

                    on: on
                    self:
                        about: By itself.
                        rust: Alone
                """
            Then the formatted hyway should be:
                """
                ## options (*)

                    status
                    is on: yes or no
                    level: { type: count, default: 2 }
                    places:
                        type: list of spot
                        about: "Where it stands, by day."
                    glow:
                        type: number
                        about: How bright it is when nobody has touched it for a while.

                ## event (!)

                    blink:
                        level
                        times: { type: count, rust: u32 }
                    stop: {}

                ## status (|)

                    on: on
                    self: { about: By itself., rust: Alone }
                """

    Rule: Each level is four spaces deeper, with one blank line between blocks

        Scenario: Logic with blank lines in it and levels of its own
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                # Lamp glowing
                ## glow (#)


                      Then when level > 0
                        emit glow

                      set level to 0
                """
            Then the formatted hyway should be:
                """
                # Lamp glowing

                ## glow (#)

                    Then when level > 0
                        emit glow
                    set level to 0
                """

        Scenario: A scenario moves with its tables and keeps its texts
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                ```
                ## Scenarios

                    Scenario Outline: It says so
                      Given the lamp
                        | level   | 1 |
                      Then it should say
                        """
                        On

                          and on


                        """


                      Examples:
                        | a |
                ```
            Then the formatted hyway should be:
                ```
                ## Scenarios

                    Scenario Outline: It says so
                        Given the lamp
                            | level   | 1 |
                        Then it should say
                            """
                            On

                              and on


                            """

                        Examples:
                            | a |
                ```

    Rule: A page's blocks are laid out as the others are

        Scenario: What the player sees, its pictures and its board
            When I format the hyway file "games/lamp/hyway/page.hyway":
                """
                # Lamp page

                ## Page

                      title: Lamp
                      overlay:
                        | status | text  |
                        | out    | Dark: relight with a match |

                ## Pictures

                    lamp: 60 wide, 80 high, 2 frames
                      Off: 0

                ## Look

                      page: on #000000

                ## Board

                    Let _size_ be a grid size with width: 2, height

                    And each _spot_ in spots
                      Draw lamp at spot, 2 wide
                        with high: 2, line: glow of spot
                        named: Lamp with a wick, lit: {glow of spot}
                        pressed: light with spot
                """
            Then the formatted hyway should be:
                """
                # Lamp page

                ## Page

                    title: Lamp
                    overlay:
                        | status | text                       |
                        | out    | Dark: relight with a match |

                ## Pictures

                    lamp: 60 wide, 80 high, 2 frames
                        Off: 0

                ## Look

                    page: on #000000

                ## Board

                    Then let _size_ be a grid size with width -> 2, height
                    each _spot_ in spots
                        draw lamp at spot, 2 wide
                            with high -> 2, line -> glow of spot
                            named: Lamp with a wick, lit: {glow of spot}
                            pressed: light with spot
                """

        Scenario: A game's pictures, with their icons, inks and tables
            When I format the hyway file "games/lamp/hyway/pictures.hyway":
                """
                # Lamp pictures

                ## Icons

                      white: restart, pause

                ## Inks

                      wick: lined #333333, 2 thick

                ## lamp {state} (&)

                It hangs from its hook.

                      |state|colour|
                      | on | #ffd166 at 0.9 |
                      | burnt out → | |

                      60 wide, 80 high
                      each _side_ in 10, 50
                        together

                          Circle at {side} across, 30 down, 8 round, filled {colour}
                      path M0 0L10  10Z, wick
                """
            Then the formatted hyway should be:
                """
                # Lamp pictures

                ## Icons

                    white: restart, pause

                ## Inks

                    wick: lined #333333, 2 thick

                ## lamp {state} (&)

                It hangs from its hook.

                    | state       | colour         |
                    | on          | #ffd166 at 0.9 |
                    | burnt out → |                |

                    60 wide, 80 high
                    each _side_ in 10, 50
                        together
                            Circle at {side} across, 30 down, 8 round, filled {colour}
                    path M0 0L10  10Z, wick
                """

        Scenario: A table with a row of more or fewer cells is kept
            When I format the hyway file "games/lamp/hyway/pictures.hyway":
                """
                # Lamp pictures

                ## lamp {state} (&)

                    | state | colour |
                    | on | #ffd166 | bright |

                    60 wide, 80 high
                """
            Then the hyway file should be as it was

    Rule: What hyway does not know is kept

        Scenario: Native code, prose and blocks under other headings
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                # Lamp glowing

                ## glow (#)

                    Then set level to 1

                Rust says it in place, And So On.

                    **rust**
                    pub fn glow(&mut self) {
                      self.level = 1;


                      Scenario::new();
                    }

                ## dim (#)

                    Whenever it is late
                      set level to 0

                ## Ideas

                      Let it glow
                        And: a lot
                """
            Then the hyway file should be as it was

        Scenario: A file in another version of the format is not touched
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                ---
                hyway: 2
                ---
                # Lamp glowing
                ## glow (trans)
                """
            Then the hyway file should be as it was

    Rule: Front matter says only what the file's place does not

        Scenario Outline: The project's version and the kind of the place are left out
            When I format the hyway file "<file>":
                """
                ---
                hyway: 1
                kind: <kind>
                ---

                # Lamp
                """
            Then the formatted hyway should be:
                """
                # Lamp
                """

            Examples:
                | file                                  | kind     |
                | languages/hyway/core/lamps/lamp.hyway  | wrapping |
                | languages/hyway/core/lamps/index.hyway | area     |
                | games/lamp/hyway/game.hyway            | game     |
                | games/lamp/hyway/glowing.hyway         | topic    |

        Scenario: A kind that differs from the place is kept
            When I format the hyway file "games/lamp/hyway/glowing.hyway":
                """
                ---
                hyway: 1
                kind: game # not a topic
                ---

                # Lamp
                """
            Then the formatted hyway should be:
                """
                ---
                kind: game # not a topic
                ---

                # Lamp
                """

        Scenario: The kind of a wrapping's export moves to its title
            When I format the hyway file "languages/hyway/core/lamps/glow.hyway":
                """
                ---
                kind: function
                ---

                # glow

                How brightly it glows.
                """
            Then the formatted hyway should be:
                """
                # glow (%)

                How brightly it glows.
                """

    Rule: The command formats the wrappings and every game, or the games it is given

        Background:
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "languages/hyway/core/glow.hyway" is
                """
                # glow (function)
                """
            And the project's file "games/lamp/hyway/game.hyway" is
                """
                # Lamp

                ## options (options)
                """

        Scenario: A file that is not as it should be is written
            Given I ran the hyway command "format"
            When I run the hyway command "format"
            Then the hyway command should say
                """
                languages/hyway: 0 of 1 files written
                games/lamp/hyway: 0 of 1 files written
                """
            And the hyway command should have passed
            And "games/lamp/hyway/game.hyway" should read
                """
                # Lamp

                ## options (*)

                """

        Scenario: One game alone
            When I run the hyway command "format lamp"
            Then the hyway command should say
                """
                wrote games/lamp/hyway/game.hyway
                games/lamp/hyway: 1 of 1 files written
                """

        Scenario: A check writes nothing and fails when a file differs
            Given I ran the hyway command "format lamp"
            When I run the hyway command "format --check"
            Then the hyway command should say
                """
                languages/hyway/core/glow.hyway is not as hyway format writes it
                languages/hyway: 1 of 1 files differ; run hyway format
                games/lamp/hyway: 1 files as formatted
                """
            And the hyway command should have failed

        Scenario: A game that is not there
            When I run the hyway command "format candle"
            Then the hyway command should say
                """
                games/candle/hyway: it is not there
                """
            And the hyway command should have failed

    Rule: What only the whole game can tell is safe is shortened

        Background:
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "games/lamp/hyway/game.hyway" is
                """
                # Lamp

                ## options (*)

                    level: count
                    top level: count
                    places: count

                ## mood (|)

                    calm: It glows.
                    up: It rises.
                    bright: It shines.

                ## lamp state ($)

                    options
                    mood
                    places: list of count
                    bright: yes or no
                    glow: count

                ## Steps

                    Given a calm lamp
                        set mood to "calm"
                        set glow to level of options
                """

        Scenario: Choice words, options and items taken from a list
            Given the project's file "games/lamp/hyway/glowing.hyway" is
                """
                # Lamp glowing

                ## dim (#)

                    Where _place_ is *count*
                    But refuses when level of options < 1 with "calm level of options, not {level of options}"
                    Then take place from places when mood is "calm"
                    take 1 from glow
                    set glow to top level of options - level of options
                    set mood to "bright" unless mood is "up"
                    add places of options to glow

                ## dimmed (?)

                    Where _options_
                    Then give level of options > 1
                """
            And I ran the hyway command "format lamp"
            When I run the hyway command "format lamp"
            Then the hyway command should say
                """
                games/lamp/hyway: 0 of 2 files written
                """
            And "games/lamp/hyway/glowing.hyway" should read
                """
                # Lamp glowing

                ## dim (#)

                    Where _place_ is *count*
                    But refuses when level < 1 with "calm level of options, not {level}"
                    Then remove place from places when mood is calm
                    take 1 from glow
                    set glow to top level - level
                    set mood to "bright" unless mood is up
                    add places of options to glow

                ## dimmed (?)

                    Where _options_
                    Then give level of options > 1

                """
            And "games/lamp/hyway/game.hyway" should read
                """
                # Lamp

                ## options (*)

                    level: count
                    top level: count
                    places: count

                ## mood (|)

                    calm: It glows.
                    up: It rises.
                    bright: It shines.

                ## lamp state ($)

                    options
                    mood
                    places: list of count
                    bright: yes or no
                    glow: count

                ## Steps

                    Given a calm lamp
                        set mood to calm
                        set glow to level of options

                """

        Scenario: A game that holds texts keeps its quotes
            Given the project's file "games/lamp/hyway/glowing.hyway" is
                """
                # Lamp glowing

                ## named (?)

                    Where _name_ is *text*
                    Then give name is "calm"

                """
            When I run the hyway command "format lamp"
            Then "games/lamp/hyway/glowing.hyway" should read
                """
                # Lamp glowing

                ## named (?)

                    Where _name_ is *text*
                    Then give name is "calm"

                """
