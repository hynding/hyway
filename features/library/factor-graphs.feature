@typescript @rust
Feature: Factor graphs
    Each factor has its variables and a weight per combination of their states, the last variable changing
    first. Chances have a row per variable, parted by semicolons.

    Scenario: a variable is as likely as its only factor says
        Given variables with "2" states
        And the factors
            | variables | weights |
            | 0         | 1,3     |
        When I propagate beliefs
        Then the beliefs should be "0.25,0.75"
        And the beliefs should be settled

    Scenario: what is known of one variable reaches the others along a chain
        Given variables with "2,2,2" states
        And the factors
            | variables | weights         |
            | 0         | 0.9,0.1         |
            | 0,1       | 0.8,0.2,0.2,0.8 |
            | 1,2       | 0.8,0.2,0.2,0.8 |
        When I propagate beliefs
        Then the beliefs should be "0.9,0.1;0.74,0.26;0.644,0.356"
        And the beliefs should be settled

    Scenario: a factor can join variables with different numbers of states
        Given variables with "2,3" states
        And the factors
            | variables | weights     |
            | 0,1       | 1,2,3,4,5,5 |
            | 1         | 1,0,1       |
        When I propagate beliefs
        Then the beliefs should be "0.307692,0.692308;0.384615,0,0.615385"

    Scenario: beliefs go round in a loop and settle near the truth
        Given variables with "2,2,2" states
        And the factors
            | variables | weights |
            | 0         | 2,1     |
            | 0,1       | 2,1,1,2 |
            | 1,2       | 2,1,1,2 |
            | 2,0       | 2,1,1,2 |
        When I propagate beliefs
        Then the beliefs should be settled
        And the beliefs should be "0.677915,0.322085;0.576249,0.423751;0.576249,0.423751"

    Scenario: a round passes beliefs on once
        Given variables with "2,2" states
        And the factors
            | variables | weights         |
            | 0         | 0.9,0.1         |
            | 0,1       | 0.8,0.2,0.2,0.8 |
        And the options
            | max rounds | 1 |
        When I propagate beliefs
        Then the beliefs should be "0.9,0.1;0.5,0.5"
        And the beliefs should not be settled

    Scenario: a variable without factors may be in any state
        Given variables with "4" states
        When I propagate beliefs
        Then the beliefs should be "0.25,0.25,0.25,0.25"

    Scenario Outline: factors that do not fit, or rule out everything, fail
        Given variables with "2,2" states
        And the factors
            | variables   | weights   |
            | <variables> | <weights> |
            | 0           | 1,0       |
        Then propagating beliefs should fail with "<message>"

        Examples:
            | variables | weights | message                                                    |
            | 0,1       | 1,2     | a factor must have a weight for each combination of states |
            | 5         | 1,2     | a factor must have a weight for each combination of states |
            | 0         | 0,1     | the factors rule out every combination of states           |
            | 0,1       | 0,0,0,0 | the factors rule out every combination of states           |
