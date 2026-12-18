@typescript @rust
Feature: Random forests
    Trees are written as in decision-trees.feature. Scenarios that list their random numbers grow the
    same forest in every language; seeded scenarios use each language's own seeded random, so they
    only check what any seed gives.

    Background:
        Given the training set
            | size | weight | label |
            | 1    | 1      | small |
            | 2    | 2      | small |
            | 3    | 1      | small |
            | 7    | 8      | big   |
            | 8    | 9      | big   |
            | 9    | 7      | big   |

    Scenario: each tree grows on its own bootstrap sample and tries a random feature at each split
        Given the options
            | tree count | 2 |
        And the random numbers "0.7,0.1,0.9,0.9,0.1"
        When I grow a random forest
        Then the random forest should have 2 trees
        And random forest tree 1 should be "(f0 <= 4.5 ? small : big)"
        And random forest tree 2 should be "(f1 <= 4 ? small : big)"

    Scenario: trees grown on copies of one sample all vote for its label
        Given the options
            | tree count | 3 |
        And the random numbers "0"
        When I grow a random forest
        Then the random forest votes for "9,9" should be "small,small,small"
        And the random forest should predict "small" for "9,9"

    Scenario: a seeded forest separates labels that every feature separates
        Given the options
            | tree count | 25 |
        And a seeded random with seed 7
        When I grow a random forest
        Then the random forest should have 25 trees
        And the random forest should predict "small" for "1.5,1.5"
        And the random forest should predict "big" for "8.5,8"

    Scenario: a forest grows 100 trees by default
        Given a seeded random with seed 1
        When I grow a random forest
        Then the random forest should have 100 trees

    Scenario: growing a forest with more labels than samples fails
        Given the training set has an extra label
        Then growing a random forest should fail with "samples and labels must have the same length"

    Scenario Outline: growing a forest fails on unusable options
        Given the options
            | <option> | <value> |
        Then growing a random forest should fail with "<message>"

        Examples:
            | option            | value | message                                                    |
            | tree count        | 0     | tree count must be a whole number of at least 1            |
            | sample size       | 0     | sample size must be a whole number of at least 1           |
            | min samples split | 1     | min samples split must be a whole number of at least 2     |
            | feature count     | 3     | feature count must be between 1 and the number of features |
