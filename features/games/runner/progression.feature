@typescript @rust
Feature: Runner progression
    Every level (a fixed distance) the speed rises, waves come closer together and grow,
    each up to a configurable cap.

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

    Scenario: a wave spawns once the distance reaches the spawn gap
        Given the options
            | base spawn gap | 300 |
            | min spawn gap  | 300 |
            | max wave size  | 1   |
        And a new game
        And the game has started
        When the game ticks 19 times
        Then there should be 0 obstacles
        When the game ticks
        Then there should be 1 obstacle
        And the events should include "spawn"

    Scenario: the max wave size is limited to the largest wave
        Given the options
            | max wave size | 4 |
        Then a new game should fail with "max wave size must be between 1 and 3"
