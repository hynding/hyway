@typescript @rust
Feature: Queue sort status
    The game is solved when every queue is empty or complete, and stuck when it is not solved and
    no pour is possible. In a queues string, "/" separates the queues and "," the items, bottom
    first; "." is an empty slot, and each queue lists as many slots as the queue size.

    Scenario Outline: the status follows from the queues
        Given the queues "<queues>"
        Then the status should be "<status>"

        Examples:
            | queues          | status  |
            | A,A/B,B/.,.     | solved  |
            | A,A/.,./.,.     | solved  |
            | A,B/B,A/.,.     | playing |
            | A,./A,./.,.     | playing |
            | A,B/B,A/A,B     | stuck   |
            | A,B,./B,A,A/C,C,C | stuck |

    Scenario: a queue full of one kind is complete, a part-filled one is not
        Given the queues
            | A | A | A |
            | B | B | . |
        Then queue 1 should be complete
        And queue 2 should not be complete

    Scenario: a pour is possible onto matching items with room for the run
        Given the queues
            | A | B | . |
            | C | B | . |
            | C | . | . |
        Then queue 1 can pour into queue 2
        And queue 1 can't pour into queue 3

    Scenario Outline: queues that can't be played are rejected
        Then a game on the queues "<queues>" of <size> should fail with "<message>"

        Examples:
            | queues  | size | message                             |
            |         | 4    | there must be at least one queue    |
            | A,A,A   | 2    | every queue must fit the queue size |
            | A,A/B,B | 9    | queue size must be between 2 and 8  |
