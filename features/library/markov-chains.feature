@typescript @rust
Feature: Markov chains
    The states are places in a row, each with a weight. A step draws whether to go back (below 0.5) or on,
    then whether it is taken.

    Scenario: a step to a likelier state is always taken, and one to a less likely state by its weight
        Given the row of weights "1,2,1"
        And the random numbers "0.9,0.9,0.9,0.6,0.9,0.4"
        And the options
            | sample count  | 3 |
            | burn in count | 0 |
        When I draw states from place 0
        Then the drawn states should be "1,1,2"
        And the accepted share should be 0.666667

    Scenario: the first steps are not kept, and then one of some
        Given the row of weights "1,1,1,1,1,1"
        And the random numbers "0.9,0.5"
        And the options
            | sample count     | 2 |
            | burn in count    | 1 |
            | steps per sample | 2 |
        When I draw states from place 0
        Then the drawn states should be "3,5"

    Scenario: states are drawn about as often as their weights say
        Given the row of weights "1,2,4,2,1"
        And a seeded random with seed 5
        And the options
            | sample count | 20000 |
        When I draw states from place 0
        Then the drawn states should have about the shares "0.1,0.2,0.4,0.2,0.1"

    Scenario Outline: unusable options fail
        Given the row of weights "1,2"
        And the random numbers "0"
        And the options
            | <option> | 0 |
        Then drawing states from place 0 should fail with "<message>"

        Examples:
            | option           | message                                               |
            | sample count     | sample count must be a whole number of at least 1     |
            | steps per sample | steps per sample must be a whole number of at least 1 |
