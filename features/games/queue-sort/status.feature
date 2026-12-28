@typescript @rust
Feature: Queue sort status
    The game is solved when every queue is empty or complete, and stuck when it is not solved and
    no pour is possible. In a queues string, "/" separates the queues and "," the items, bottom
    first; "." is an empty slot, and each queue lists as many slots as the queue size.

    Scenario Outline: the status follows from the queues
        Given the queues "<queues>"
        Then the status should be "<status>"

        Examples:
            | queues            | status  |
            | 1,1/2,2/.,.       | solved  |
            | 1,1/.,./.,.       | solved  |
            | 1,2/2,1/.,.       | playing |
            | 1,./1,./.,.       | playing |
            | 1,2/2,1/1,2       | stuck   |
            | 1,2,./2,1,1/3,3,3 | stuck   |

    Scenario: a queue full of one kind is complete, a part-filled one is not
        Given the queues
            | 1 | 1 | 1 |
            | 2 | 2 | . |
        Then queue 1 should be complete
        And queue 2 should not be complete

    Scenario: a pour is possible onto matching items with room for the run
        Given the queues
            | 1 | 2 | . |
            | 3 | 2 | . |
            | 3 | . | . |
        Then queue 1 can pour into queue 2
        And queue 1 can't pour into queue 3
