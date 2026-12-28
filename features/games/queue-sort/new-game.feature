@typescript @rust
Feature: Queue sort new game
    A new game shuffles every item into one full queue per kind and adds the empty queues. No
    queue starts complete, and the solver can sort the deal. The options are checked first.

    Scenario Outline: a new deal is ready to play
        Given the options
            | queue size   | <size>  |
            | kinds        | <kinds> |
            | empty queues | <empty> |
        When I start a new game with seed <seed>
        Then there should be <queues> queues of <size>
        And each kind should fill one queue
        And no queue should be complete
        And the game should be solvable
        And the status should be "playing"

        Examples:
            | size | kinds | empty | queues | seed |
            | 4    | 6     | 2     | 8      | 1    |
            | 4    | 12    | 2     | 14     | 2    |
            | 2    | 2     | 1     | 3      | 3    |
            | 3    | 5     | 1     | 6      | 4    |
            | 8    | 4     | 4     | 8      | 5    |

    Scenario: the defaults are 6 kinds in queues of 4 with 2 empty queues
        When I start a new game with seed 7
        Then there should be 8 queues of 4
        And the moves should be 0
        And no queue should be selected

    Scenario: the same seed deals the same queues
        When I start two new games with seed 11
        Then both games should have the same queues

    Scenario Outline: invalid options are rejected
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option       | value | message                              |
            | queue size   | 1     | queue size must be between 2 and 8   |
            | queue size   | 9     | queue size must be between 2 and 8   |
            | kinds        | 1     | kinds must be between 2 and 12       |
            | kinds        | 13    | kinds must be between 2 and 12       |
            | empty queues | 0     | empty queues must be between 1 and 4 |
            | empty queues | 5     | empty queues must be between 1 and 4 |

    Scenario Outline: queues that can't be played are rejected
        Given the options
            | queue size | <size> |
        Then a game on the queues "<queues>" should fail with "<message>"

        Examples:
            | queues  | size | message                             |
            |         | 4    | there must be at least one queue    |
            | 1,1,1   | 2    | every queue must fit the queue size |
            | 1,1/2,2 | 9    | queue size must be between 2 and 8  |
