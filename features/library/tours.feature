@typescript @rust
Feature: Tours

    Round trips through places on a plane, written as the places in order, numbered from 0. A tour
    goes back to its first place.

    Background:
        Given the places "0,0 0,3 4,3 4,0"

    Scenario Outline: a tour is as long as all its ways and the way back
        Then the tour "<tour>" should be <length> long

        Examples:
            | tour    | length |
            | 0,1,2,3 | 14     |
            | 0,2,1,3 | 18     |
            | 2       | 0      |

    Scenario: a nearest neighbour tour always goes on to the nearest place left
        Given the places "0,0 1,0 -2,0 5,0"
        Then the nearest neighbour tour from 0 should be "0,1,2,3"
        And the nearest neighbour tour from 3 should be "3,1,0,2"

    Scenario: a nearest neighbour tour from no place fails
        Then finding the nearest neighbour tour from 4 should fail with "node 4 is outside a graph of 4 nodes"

    Scenario Outline: a random reversal turns a stretch around
        Given the random numbers "<random numbers>"
        Then a random reversal of "<items>" should be "<reversed>"

        Examples:
            | random numbers | items     | reversed  |
            | 0.2,0.6        | a,b,c,d,e | a,d,c,b,e |
            | 0.99,0         | a,b,c     | c,b,a     |
            | 0.5            | a,b,c     | a,b,c     |
            | 0              |           |           |

    Scenario Outline: an order crossover keeps a stretch of one parent and the order of the other
        Given the random numbers "<random numbers>"
        Then an order crossover of "<parent>" and "<other parent>" should be "<child>"

        Examples:
            | random numbers | parent    | other parent | child     |
            | 0.2,0.4        | a,b,c,d,e | e,d,c,b,a    | e,b,c,d,a |
            | 0,0.99         | a,b,c     | c,b,a        | a,b,c     |
            | 0              |           |              |           |

    Scenario: parents of different lengths have no child
        Given the random numbers "0"
        Then an order crossover of "a,b" and "a" should fail with "parents must have the same length"

    Rule: an ant colony strengthens the ways of short tours

        Scenario: a round marks the ants' tours, the shorter the stronger
            Given the options
                | ant count   | 1 |
                | round count | 1 |
            And the random numbers "0.99"
            When I send out an ant colony
            Then the colony's best tour should be "0,1,2,3" with a length of 14
            And the colony's trail from 0 to 1 should be 0.107143
            And the colony's trail from 1 to 0 should be 0.107143
            And the colony's trail from 0 to 2 should be 0.035714

        Scenario: a colony finds the shortest tour where the greedy one is not
            Given the places "0,0 1,0 -2,0 5,0 -11,0"
            And a seeded random with seed 4
            When I send out an ant colony
            Then the colony's best tour should be 32 long

        Scenario: places in one spot are no trouble
            Given the places "1,1 1,1 1,1"
            And a seeded random with seed 4
            When I send out an ant colony
            Then the colony's best tour should be 0 long

        Scenario: without any pull an ant goes on to the first place left
            Given the options
                | ant count   | 1 |
                | round count | 2 |
                | evaporation | 1 |
            And the random numbers "0"
            When I send out an ant colony
            Then the colony's best tour should be 14 long

        Scenario Outline: a colony fails on unusable options
            Given the options
                | <option> | <value> |
            And the random numbers "0"
            Then sending out an ant colony should fail with "<message>"

            Examples:
                | option      | value | message                                        |
                | ant count   | 0     | ant count must be a whole number of at least 1 |
                | evaporation | 2     | evaporation must be between 0 and 1            |

        Scenario: a colony without places fails
            Given the places ""
            And the random numbers "0"
            Then sending out an ant colony should fail with "place count must be a whole number of at least 1"

    Scenario Outline: a weighted index is as likely as its share of the weights
        Given the random numbers "<random number>"
        Then a weighted index of "<weights>" should be "<index>"

        Examples:
            | random number | weights | index |
            | 0             | 1,3     | 0     |
            | 0.24          | 1,3     | 0     |
            | 0.25          | 1,3     | 1     |
            | 0             | 0,2     | 1     |
            | 0.999         | 2,0     | 0     |
            | 0.5           | 0,0     | none  |
            | 0.5           |         | none  |

    Scenario: a weight below nothing fails
        Given the random numbers "0"
        Then a weighted index of "1,-1" should fail with "weights must be at least 0"
