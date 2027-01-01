@typescript @rust
Feature: Components
    Rows are parted by semicolons.

    Rule: principal components are the directions in which samples vary most

        Scenario: most of the variance comes first
            When I find 2 principal components of "1,1;3,3;2,4;4,2"
            Then the means should be "2.5,2.5"
            And the components should be "0.707107,0.707107;0.707107,-0.707107"
            And the variances should be "1.5,1"

        Scenario: samples on a line have one component
            When I find 1 principal components of "0,0;2,4;4,8"
            Then the components should be "0.447214,0.894427"
            And the variances should be "13.333333"
            And the sample "2,4" should be projected to "0"
            And the sample "4,8" should be projected to "4.472136"

        Scenario: a sample with another number of features is nowhere along them
            When I find 1 principal components of "0,0;2,4"
            Then projecting the sample "1" should fail with "sample must have as many features as the samples"

        Scenario Outline: there are no more components than features
            Then finding <component count> principal components of "0,0;2,4" should fail with "<message>"

            Examples:
                | component count | message                                              |
                | 0               | component count must be a whole number of at least 1 |
                | 3               | component count must be between 1 and 2              |

    Rule: non-negative factors add up to a matrix

        Scenario: one part is found at once
            Given the random numbers "0.5"
            And the options
                | part count  | 1 |
                | round count | 1 |
            When I find the non-negative factors of "1,2;2,4"
            Then the weights should be "0.333333;0.666667"
            And the parts should be "3,6"
            And the factors should cost 0

        Scenario: no rounds leave the random factors
            Given the random numbers "0.5"
            And the options
                | part count  | 1 |
                | round count | 0 |
            When I find the non-negative factors of "1,2;2,4"
            Then the weights should be "0.5;0.5"
            And the factors should cost 20.75

        Scenario: two parts are told apart
            Given a seeded random with seed 7
            And the options
                | part count | 2 |
            When I find the non-negative factors of "1,1,0,0;0,0,1,1;2,2,0,0;1,1,1,1"
            Then the factors should cost about 0

        Scenario Outline: unusable matrices and options fail
            Given the random numbers "0.5"
            And the options
                | part count  | <part count>  |
                | round count | 1             |
            Then finding the non-negative factors of "<matrix>" should fail with "<message>"

            Examples:
                | matrix | part count | message                                         |
                | 1,-1   | 1          | the matrix must have no number below 0          |
                | 1,1    | 0          | part count must be a whole number of at least 1 |
