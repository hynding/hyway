Feature: Statistics

    @typescript @rust
    Rule: summaries match in every language

        Scenario Outline: the mean adds the values in order and divides by their count
            Then the mean of "<values>" should be about <mean>

            Examples:
                | values  | mean |
                | 1,2,3,6 | 3    |
                | -2,2    | 0    |
                | 0.5     | 0.5  |

        Scenario: the mean of no values fails
            Then the mean of "" should fail with "values must not be empty"

        Scenario Outline: the Euclidean distance is the straight line between two points
            Then the Euclidean distance between "<point>" and "<other point>" should be about <distance>

            Examples:
                | point | other point | distance |
                | 0,0   | 3,4         | 5        |
                | 1,2,3 | 1,2,3       | 0        |
                | 1,2,2 | 0,0,0       | 3        |
                | 2     | -1          | 3        |

        Scenario: points of different dimensions have no distance
            Then the Euclidean distance between "1,2" and "1,2,3" should fail with "points must have the same number of coordinates"

        Scenario Outline: a random number is as far between its ends as the random says
            Then the random number between <low> and <high> with a fixed random of <random> should be about <number>

            Examples:
                | low | high | random | number |
                | 2.0 | 4.0  | 0.0    | 2.0    |
                | 2.0 | 4.0  | 0.5    | 3.0    |
                | -1.0 | 1.0 | 0.75   | 0.5    |

        Scenario Outline: the harmonic number adds 1/k for k from 1 to n
            Then the harmonic number of <n> should be about <total>

            Examples:
                | n | total              |
                | 0 | 0                  |
                | 1 | 1                  |
                | 4 | 2.083333333333333  |

    @typescript
    Rule: a harmonic number of a negative or fractional n fails in TypeScript, where numbers are not whole by type

        Scenario Outline: the harmonic number needs a whole n
            Then the harmonic number of <n> should fail with "n must be a whole number of at least 0"

            Examples:
                | n   |
                | -1  |
                | 1.5 |
