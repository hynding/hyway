@typescript @rust
Feature: Queue sort pouring
    Each row of a queues table is one queue, bottom first, and "." is an empty slot; the table's
    width is the queue size. Queues are numbered from 1. A pour moves the whole run of one kind on
    top of a queue onto an empty queue or onto the same kind, and only if all of it fits.

    Scenario: a run pours into an empty queue
        Given the queues
            | A | B | B | . |
            | . | . | . | . |
            | . | . | . | . |
        When I pour queue 1 into queue 2
        Then the queues should be
            | A | . | . | . |
            | B | B | . | . |
            | . | . | . | . |
        And the events should be "pour"
        And the last pour should move 2 of "B"
        And the moves should be 1

    Scenario: a run pours onto the same kind
        Given the queues
            | A | B | . | . |
            | C | B | . | . |
        When I pour queue 1 into queue 2
        Then the queues should be
            | A | . | . | . |
            | C | B | B | . |

    Scenario Outline: a pour that breaks the rules changes nothing
        Given the queues
            | A | B | B | . |
            | C | C | A | . |
            | A | A | A | A |
            | . | . | . | . |
        When I pour queue <from> into queue <to>
        Then the events should be "reject"
        And the queues should be
            | A | B | B | . |
            | C | C | A | . |
            | A | A | A | A |
            | . | . | . | . |
        And the moves should be 0

        Examples:
            | from | to | why                                   |
            | 1    | 2  | the top kinds differ                  |
            | 2    | 1  | the top kinds differ                  |
            | 1    | 3  | the queue is full                     |
            | 3    | 4  | a complete queue can't pour           |
            | 4    | 1  | an empty queue has nothing to pour    |
            | 1    | 1  | a queue can't pour into itself        |
            | 1    | 9  | there is no queue 9                   |

    Scenario: a run pours only if all of it fits
        Given the queues
            | A | B | B | . |
            | C | C | B | . |
        When I pour queue 1 into queue 2
        Then the events should be "reject"

    Scenario: filling a queue with one kind
        Given the queues
            | A | A | A | . |
            | B | A | . | . |
            | B | . | . | . |
        When I pour queue 2 into queue 1
        Then the events should be "pour,fill"
        And queue 1 should be complete
        And the status should be "playing"

    Scenario: the last pour solves the game
        Given the queues
            | A | A | A | . |
            | B | B | B | A |
            | B | . | . | . |
        When I pour queue 2 into queue 1
        Then the events should be "pour,fill"
        When I pour queue 2 into queue 3
        Then the events should be "pour,fill,solve"
        And the status should be "solved"
        And the moves should be 2

    Scenario: a solved game takes no more pours
        Given the queues
            | A | A |
            | B | B |
            | . | . |
        Then the status should be "solved"
        When I pour queue 1 into queue 3
        Then the events should be "reject"
