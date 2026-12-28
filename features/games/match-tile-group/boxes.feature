@typescript @rust
Feature: Match tile group boxes
    With `box matches` on, a filled box of one kind also clears. The box grows with the match
    size: 2 by 2 for 3, 2 by 3 for 4, 3 by 3 for 5 and 3 by 4 for 6, either way round. With
    `exploding boxes` also on, a box blows up every tile within the blast radius of it (counting
    diagonal steps), ring by ring.

    Background:
        Given the incoming tiles are "4,5"

    Scenario Outline: the box grows with the match size
        Then the box for a match size of <match size> should be "<short>,<long>"

        Examples:
            | match size | short | long |
            | 3          | 2     | 2    |
            | 4          | 2     | 3    |
            | 5          | 3     | 3    |
            | 6          | 3     | 4    |

    Scenario: a box is not a match unless box matches are on
        Given the board
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 0 | 0 | 2 | 3 | 1 |
            | 0 | 1 | 0 | 2 | 3 |
        When I swap "1,4" with "2,4"
        Then the events should be "reject"

    Scenario: a 2 by 2 box clears with a match size of 3
        Given the options
            | box matches | true |
        And the board
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 0 | 0 | 2 | 3 | 1 |
            | 0 | 1 | 0 | 2 | 3 |
        When I swap "1,4" with "2,4"
        Then the events should be "swap,clear,drop"
        And the board should be
            | 5 | 5 | 1 | 2 | 3 |
            | 4 | 5 | 2 | 3 | 1 |
            | 2 | 3 | 3 | 1 | 2 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 1 | 2 | 3 |
        And the score should be 40
        And the exploded tiles should be ""

    Scenario: an exploding box clears every tile within the blast radius
        Given the options
            | box matches     | true |
            | exploding boxes | true |
            | blast radius    | 1    |
        And the board
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 0 | 0 | 2 | 3 | 1 |
            | 0 | 1 | 0 | 2 | 3 |
        When I swap "1,4" with "2,4"
        Then the exploded tiles should be "0,2 1,2 2,2 2,3 2,4"
        And the board should be
            | 4 | 5 | 4 | 2 | 3 |
            | 5 | 4 | 5 | 3 | 1 |
            | 4 | 5 | 4 | 1 | 2 |
            | 2 | 3 | 1 | 3 | 1 |
            | 3 | 1 | 2 | 2 | 3 |
        And the score should be 90

    Scenario: a larger blast radius reaches further rings
        Given the options
            | box matches     | true |
            | exploding boxes | true |
            | blast radius    | 2    |
        And the board
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 0 | 0 | 2 | 3 | 1 |
            | 0 | 1 | 0 | 2 | 3 |
        When I swap "1,4" with "2,4"
        Then the exploded tiles should be "0,1 1,1 2,1 3,1 0,2 1,2 2,2 3,2 2,3 3,3 2,4 3,4"

    Scenario Outline: box options are checked
        Given the options
            | width           | 8         |
            | height          | 6         |
            | box matches     | <boxes>   |
            | exploding boxes | <explode> |
            | blast radius    | <radius>  |
        Then a new game should fail with "<message>"

        Examples:
            | boxes | explode | radius | message                                                 |
            | false | true    | 1      | exploding boxes need box matches                        |
            | true  | true    | 0      | blast radius must be between 1 and half the longest side |
            | true  | true    | 5      | blast radius must be between 1 and half the longest side |
