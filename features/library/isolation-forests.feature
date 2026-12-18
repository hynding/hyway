Feature: Isolation forests
    An isolation tree is written "(f<feature> <= <threshold> ? <at or below> : <above>)", with a leaf
    written as its size in brackets, "[2]". Sample columns are the features in order.

    @typescript @rust
    Rule: isolation forests match in every language

    Scenario Outline: the average path length of a binary search tree of n items
        Then the average path length of <size> should be about <length>

        Examples:
            | size | length             |
            | 0    | 0                  |
            | 1    | 0                  |
            | 2    | 1                  |
            | 3    | 1.6666666666666667 |
            | 4    | 2.1666666666666665 |

    Scenario: a tree splits on a random feature at a random value until each sample is isolated
        Given the samples
            | x  |
            | 1  |
            | 2  |
            | 3  |
            | 10 |
        And the options
            | tree count  | 1 |
            | sample size | 4 |
        And the random numbers "0.5"
        When I grow an isolation forest
        Then isolation tree 1 should be "(f0 <= 5.5 ? (f0 <= 2 ? [2] : [1]) : [1])"
        And the path length of "10" in isolation tree 1 should be about 1
        And the path length of "1" in isolation tree 1 should be about 3
        And the anomaly score of "10" should be about 0.7262123
        And the anomaly score of "1" should be about 0.3829916

    Scenario: a node of samples that are all alike stays a leaf
        Given the samples
            | x | y |
            | 4 | 4 |
            | 4 | 4 |
            | 4 | 4 |
        And the options
            | tree count | 1 |
        And the random numbers "0.5"
        When I grow an isolation forest
        Then isolation tree 1 should be "[3]"

    Scenario Outline: a seeded forest scores an outlier above the samples around it
        Given the samples
            | x   | y   |
            | 1   | 1   |
            | 1.2 | 0.9 |
            | 0.8 | 1.1 |
            | 1.1 | 1.3 |
            | 0.9 | 0.7 |
            | 1.3 | 1.0 |
            | 0.7 | 0.9 |
            | 1.0 | 1.2 |
            | 1.2 | 1.2 |
            | 0.8 | 0.8 |
            | 1.1 | 0.9 |
            | 0.9 | 1.1 |
            | 9   | 9   |
        And a seeded random with seed <seed>
        When I grow an isolation forest
        Then the isolation forest should have 100 trees and a sample size of 13
        And the anomaly score of "9,9" should be above 0.6
        And the anomaly score of "1,1" should be below 0.5

        Examples:
            | seed |
            | 1    |
            | 42   |

    Scenario Outline: growing a forest fails on unusable samples or options
        Given the samples
            | x |
            | 1 |
            | 2 |
        And the options
            | <option> | <value> |
        Then growing an isolation forest should fail with "<message>"

        Examples:
            | option      | value | message                                          |
            | tree count  | 0     | tree count must be a whole number of at least 1  |
            | sample size | 1     | sample size must be a whole number of at least 2 |

    Scenario: growing a forest on one sample fails
        Given the samples
            | x |
            | 1 |
        Then growing an isolation forest should fail with "samples must have at least 2 items"

    Scenario: scoring a sample without the split's feature fails
        Given the samples
            | x | y |
            | 1 | 1 |
            | 2 | 2 |
        And the options
            | tree count | 1 |
        And the random numbers "0.5"
        When I grow an isolation forest
        Then scoring the sample "1" should fail with "sample has too few features"

    @typescript
    Rule: a size that is not whole fails in TypeScript, where numbers are not whole by type

    Scenario Outline: the average path length needs a whole size
        Then the average path length of <size> should fail with "size must be a whole number of at least 0"

        Examples:
            | size |
            | -1   |
            | 1.5  |
