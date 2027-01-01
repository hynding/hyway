@typescript @rust
Feature: Problem solving
    Ways to put a solution together, each shown on problems they are known for.

    Rule: a divided solution solves the parts of a problem first

        Scenario Outline: numbers are sorted by halves, which are merged
            Then "<numbers>" sorted by halves should be "<sorted>"

            Examples:
                | numbers     | sorted      |
                | 5,2,4,7,1,3 | 1,2,3,4,5,7 |
                | 2,1,2       | 1,2,2       |
                | 9           | 9           |
                |             |             |

    Rule: a memoized solution solves each part once

        Scenario Outline: the fewest coins for an amount
            Then the fewest of the coins "<coins>" for <amount> should be "<count>"

            Examples:
                | coins   | amount | count |
                | 1,3,4   | 6      | 2     |
                | 1,5,10  | 0      | 0     |
                | 5,10    | 7      | none  |
                | 1,20,50 | 10060  | 203   |

        Scenario: what comes up again is remembered
            When I work out the Fibonacci number 50 by its parts
            Then the solution should be 12586269025
            And 51 problems should have been solved

        Scenario: a problem that goes round in a circle has no solution
            Then a problem that is a part of its own part should fail with "a problem must not be a part of itself"

    Rule: a greedy selection takes what looks best and never looks back

        Scenario Outline: as many talks as fit, the first to end first
            Then the talks that fit of "<talks>" should be "<selection>"

            Examples:
                | talks                             | selection    |
                | 1-4,3-5,0-6,5-7,3-9,5-9,6-10,8-11 | 1-4,5-7,8-11 |
                | 2-3,1-2,1-3                       | 1-2,2-3      |
                |                                   |              |

        Scenario: it can miss the best
            Then the coins "4,3,1" taken greedily for 6 should be "4,1,1"
