@typescript @rust
Feature: What a build warns about

    A name that a line gives a value, by a `let`, an `each` or a search, comes before an item of the
    same phrase: from there on the phrase means the name. That is allowed, and seldom meant, so a
    build says so at its line. A warning stops nothing: the files are written all the same.

    Background:
        Given the project has each language's map
        And the project's file "hyway.yaml" is
            """
            hyway: 1
            """
        And the project's file "games/boat/hyway/game.hyway" is
            """
            # Boat

            A boat on a lake.

            ## shore = 9

            ## options (*)

                speed: { type: count, default: 3 }

            ## boat state ($)

                options
                place: count
                stops: list of count

            ## Engine

                options: speed
                shows:
                    place
                    stops
                does:
                    sail
                    restart: new boat

            ## Steps

                Given a new boat
                    do new boat with options

                When the boat sails
                    do sail
            """

    Rule: A name that hides an item is warned about, at its line

        Scenario Outline: <what>
            Given the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## reef = 4

                ## sail (#)

                    Then set place to way

                ## halfway (%)

                    Providing *count*
                    Then give place + speed

                ## at shore (?)

                    Then give place is shore

                ## past (?)

                    Where _mark_ is *count*
                    Then give place > mark

                ## way (%)

                    Providing *count*
                    Then give place + 1 when place is 0
                    <line>
                    give place + <used>
                """
            When I run the hyway command "build"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                games/boat/hyway/sailing.hyway:35: warning: the name "<name>" hides the <kind> "<name>" here: give it another name
                """

            Examples:
                | what                          | line                                              | name     | kind      | used          |
                | a constant of the game        | let _shore_ be place + 2                          | shore    | constant  | shore         |
                | a constant of the topic       | let _reef_ be place + 2                           | reef     | constant  | reef          |
                | a function that takes nothing | let _halfway_ be place + 2                        | halfway  | function  | halfway       |
                | a question                    | let _at shore_ be place + 2                       | at shore | predicate | at shore      |
                | an item of a list             | let _far_ be each _shore_ in stops as shore + 1   | shore    | constant  | length of far |
                | an item that is looked for    | give 0 when any _shore_ in stops where shore is 3 | shore    | constant  | 1             |
                | an item that is kept          | let _far_ be those _reef_ in stops where reef > 3 | reef     | constant  | length of far |

        Scenario Outline: nothing is said of <what>
            Given the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails past _shore_, as a let _shore_ would say.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## sail (#)

                    Then set place to way of 2

                ## doubled (%)

                    Where _mark_ is *count*
                    Providing *count*
                    Then give mark * 2

                ## way (%)

                    Where _<input>_ is *count*
                    Providing *count*
                    Then let _<name>_ be place + <input>
                    give <name> + 1
                """
            When I run the hyway command "build"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                """

            Examples:
                | what                                    | input | name    |
                | a name nothing else has                 | step  | next    |
                | an input, which its heading line shows  | shore | next    |
                | a field of the state or the options     | step  | speed   |
                | a function that is called with an input | step  | doubled |

        Scenario: a check warns as a build does
            Given the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## sail (#)

                    Then let _shore_ be place + 1
                    set place to shore
                """
            And I ran the hyway command "build"
            When I run the hyway command "build --check"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                games/boat/hyway/sailing.hyway:13: warning: the name "shore" hides the constant "shore" here: give it another name
                """

        Scenario: what a step means is looked at, its placeholders are not
            Given the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## reef = 4

                ## sail (#)

                    Then add 1 to place
                """
            And the project's file "games/boat/hyway/game.hyway" is
                """
                # Boat

                A boat on a lake.

                ## shore = 9

                ## options (*)

                    speed: { type: count, default: 3 }

                ## boat state ($)

                    options
                    place: count
                    stops: list of count

                ## Steps

                    Given a new boat
                        do new boat with options

                    When the boat sails to _shore_
                        where _shore_ is *count*
                        set place to shore

                    Then the boat should be near _reef_
                        where _reef_ is *count*
                        let _shore_ be reef + 1
                        expect place is shore
                """
            When I run the hyway command "build"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                games/boat/hyway/game.hyway:28: warning: the name "shore" hides the constant "shore" here: give it another name
                """

    Rule: A page is warned about what it may use itself

        Scenario Outline: <what>
            Given the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## reef = 4

                ## sail (#)

                    Then add 1 to place

                ## halfway (%)

                    Providing *count*
                    Then give place + 2

                ## depth (%)

                    Providing *count*
                    Then give 5
                """
            And the project's file "games/boat/hyway/page.hyway" is
                """
                # Boat page

                ## Page

                    title: Boat

                ## width = 40

                ## height = 20

                ## margin = 2

                ## Board

                    Then draw boat at place across, 2 down
                    each _<name>_ in stops
                        draw buoy at <name> across, 3 down
                """
            When I run the hyway command "build"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                <warning>
                """

            Examples:
                | what                                                  | name    | warning                                                                                                             |
                | a constant of its own                                 | margin  | games/boat/hyway/page.hyway:16: warning: the name "margin" hides the constant "margin" here: give it another name   |
                | a constant of the game                                | shore   | games/boat/hyway/page.hyway:16: warning: the name "shore" hides the constant "shore" here: give it another name     |
                | a function of the game that reads nothing             | depth   | games/boat/hyway/page.hyway:16: warning: the name "depth" hides the function "depth" here: give it another name     |
                | nothing is said of a topic's constant                 | reef    |                                                                                                                     |
                | nothing is said of a function that reads the state    | halfway |                                                                                                                     |
                | nothing is said of a name nothing else has            | buoy    |                                                                                                                     |

        Scenario: a rule's names are looked at too
            Given the project's file "languages/hyway/counted-items.hyway" is
                """
                # counted items (%)

                    Where _count_
                    And _item_ is rule of *count* giving <item>
                    Providing list of <item>

                    Wraps
                        In typescript, getCountedItems from hyway/core
                        In rust, called as (0.._count_).map(_item_).collect()
                """
            And the project's file "games/boat/hyway/sailing.hyway" is
                """
                # Boat sailing

                The boat sails.

                ## new boat (+)

                    Where _options_
                    Then set place to 0
                    set stops to no counts

                ## sail (#)

                    Then set stops to shallows

                ## shallows (%)

                    Providing list of *count*
                    Then give counted items of speed
                        where item of _shore_ is shore * 2
                """
            When I run the hyway command "build"
            Then the hyway command should have passed
            And the hyway command should warn
                """
                games/boat/hyway/sailing.hyway:19: warning: the name "shore" hides the constant "shore" here: give it another name
                """
