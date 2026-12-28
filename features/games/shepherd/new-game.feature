@typescript @rust
Feature: Shepherd new game
    A new game draws a look for each herd, fills each pen with critters that look like its herd,
    and brings the first critter to sort. The options are checked first.

    Scenario Outline: a new game fills both pens and brings the first critter
        When I start a new game with seed <seed>
        Then the "left" pen should have 10 critters
        And the "right" pen should have 10 critters
        And the game should be at round 1 of 10
        And the scores should be 0 for me and 0 for the shepherd
        And the status should be "playing"
        And every critter should look like something between 0 and 1
        And the herds should look at least 0.45 apart

        Examples:
            | seed |
            | 1    |
            | 7    |

    Scenario: options set the pens and the rounds
        Given the options
            | pen size | 2 |
            | rounds   | 3 |
        When I start a new game with seed 1
        Then the "left" pen should have 2 critters
        And the "right" pen should have 2 critters
        And the game should be at round 1 of 3

    Scenario Outline: a stray chance of 1 brings only strays and 0 brings none
        Given the options
            | stray chance | <chance> |
            | rounds       | 5        |
        When I start a new game with seed 2
        And I sort every critter into "stray" with seed 2
        Then my score should be <mine>
        And the game should be over

        Examples:
            | chance | mine |
            | 1      | 5    |
            | 0      | 0    |

    Scenario Outline: a new game rejects options it can't run with
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option       | value | message                              |
            | rounds       | 0     | rounds must be between 1 and 50      |
            | rounds       | 51    | rounds must be between 1 and 50      |
            | pen size     | 1     | pen size must be between 2 and 20    |
            | pen size     | 21    | pen size must be between 2 and 20    |
            | stray chance | 1.5   | stray chance must be between 0 and 1 |
            | spread       | 0.4   | spread must be between 0 and 0.3     |
