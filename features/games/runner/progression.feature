@typescript @rust
Feature: Runner progression
    Every level (a fixed distance) the speed rises, waves come closer together and grow, each up
    to a configurable cap.

    Background:
        Given the options
            | base speed           | 15   |
            | max speed            | 36   |
            | speed step           | 1    |
            | level distance       | 3000 |
            | base spawn gap       | 1400 |
            | min spawn gap        | 500  |
            | spawn gap step       | 40   |
            | max wave size        | 3    |
            | levels per wave size | 8    |
        And a new game

    Scenario Outline: the speed rises each level up to the max speed
        Given the distance is <distance>
        Then the speed should be <speed>

        Examples:
            | distance | speed |
            | 0        | 15    |
            | 2999     | 15    |
            | 3000     | 16    |
            | 30000    | 25    |
            | 63000    | 36    |
            | 1000000  | 36    |

    Scenario Outline: the spawn gap shrinks each level down to the min spawn gap
        Given the distance is <distance>
        Then the spawn gap should be <gap>

        Examples:
            | distance | gap  |
            | 0        | 1400 |
            | 3000     | 1360 |
            | 1000000  | 500  |

    Scenario Outline: waves grow every few levels up to the max wave size
        Given the distance is <distance>
        Then the wave size should be <size>

        Examples:
            | distance | size |
            | 0        | 1    |
            | 21000    | 1    |
            | 24000    | 2    |
            | 48000    | 3    |
            | 1000000  | 3    |

    Scenario: the caps are options
        Given the options
            | max speed     | 20 |
            | max wave size | 2  |
        And a new game
        And the distance is 1000000
        Then the speed should be 20
        And the wave size should be 2

    Scenario Outline: options the game cannot run with are refused
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option               | value | message                                         |
            | base speed           | 0     | base speed must be at least 1                   |
            | max speed            | 14    | max speed must be at least the base speed       |
            | level distance       | 0     | level distance must be at least 1               |
            | min spawn gap        | 1401  | min spawn gap must be at most the base spawn gap |
            | max wave size        | 4     | max wave size must be between 1 and 3           |
            | max wave size        | 0     | max wave size must be between 1 and 3           |
            | levels per wave size | 0     | levels per wave size must be at least 1         |
