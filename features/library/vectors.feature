@typescript @rust
Feature: Vectors

    A vector is a place, a move or a speed in the plane, written as "x,y". Its numbers may be fractions.

    Scenario: the sum of two vectors is one after the other
        Then the sum of the vectors "1.5,2" and "3,-1" should be about "4.5,1"

    Scenario: the difference of two vectors is the way from the second to the first
        Then the difference of the vectors "1.5,2" and "3,-1" should be about "-1.5,3"

    Scenario Outline: scaling a vector changes its length, and turns it around below zero
        Then the vector "<vector>" scaled by <scale> should be about "<scaled>"

        Examples:
            | vector | scale | scaled |
            | 1,-2   | 2.5   | 2.5,-5 |
            | 1,-2   | -1    | -1,2   |
            | 1,-2   | 0     | 0,0    |

    Scenario Outline: the length of a vector is the straight way to it
        Then the length of the vector "<vector>" should be about <length>

        Examples:
            | vector | length |
            | 3,-4   | 5      |
            | 0,0    | 0      |

    Scenario Outline: a limited vector keeps its way and is no longer than the limit
        Then the vector "<vector>" limited to <max length> should be about "<limited>"

        Examples:
            | vector | max length | limited |
            | 6,-8   | 5          | 3,-4    |
            | 3,-4   | 5          | 3,-4    |
            | 1,1    | 5          | 1,1     |
            | 6,-8   | 0          | 0,0     |
            | 0,0    | 0          | 0,0     |

    Scenario: a vector cannot be limited to less than nothing
        Then limiting the vector "1,1" to -1 should fail with "max length must be at least 0"

    Scenario Outline: a velocity bounces off the surface it moves into, and keeps its speed
        Then the velocity "<velocity>" bounced off a surface facing "<normal>" should be about "<bounced>"

        Examples:
            | velocity | normal | bounced |
            | 3,4      | -1,0   | -3,4    |
            | 3,4      | -10,0  | -3,4    |
            | 2,0      | -1,1   | 0,2     |
            | 3,4      | 0,-5   | 3,-4    |

    Scenario Outline: a velocity that leaves a surface or moves along it does not change
        Then the velocity "<velocity>" bounced off a surface facing "<normal>" should be about "<velocity>"

        Examples:
            | velocity | normal |
            | -3,4     | -1,0   |
            | 0,4      | -1,0   |
            | 3,4      | 0,0    |

    Scenario Outline: a random vector lies in its circle, and draws outside of it are passed over
        Given the random numbers "<random numbers>"
        Then a random vector at most <max length> long should be about "<vector>"

        Examples:
            | random numbers | max length | vector |
            | 0.75,0.5       | 10         | 5,0    |
            | 0.5,0          | 10         | 0,-10  |
            | 0,0,0.75,0.25  | 10         | 5,-5   |
            | 0              | 10         | 0,0    |
