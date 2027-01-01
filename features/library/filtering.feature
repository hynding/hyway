@typescript @rust
Feature: Filtering
    Rows of matrices are parted by semicolons. Measurements are parted by semicolons too, and a dash is a
    time without one. An estimate is written as its mean, then its covariance.

    Scenario: a steady number is known better with each measurement
        Given the Kalman model
            | transition        | 1 |
            | transition noise  | 0 |
            | measurement       | 1 |
            | measurement noise | 1 |
        When I filter "3;5" from "0" with a covariance of "1"
        Then the estimates should be "1.5 +- 0.5; 2.666667 +- 0.333333"

    Scenario: without a measurement it is known less well
        Given the Kalman model
            | transition        | 2   |
            | transition noise  | 0.5 |
            | measurement       | 1   |
            | measurement noise | 1   |
        When I filter "-;-" from "1" with a covariance of "1"
        Then the estimates should be "2 +- 4.5; 4 +- 18.5"

    Scenario: a speed is learnt from places
        Given the Kalman model
            | transition        | 1,1;0,1 |
            | transition noise  | 0,0;0,0 |
            | measurement       | 1,0     |
            | measurement noise | 1       |
        When I filter "1;2" from "0,0" with a covariance of "1,0;0,1"
        Then the estimates should be "0.666667,0.333333 +- 0.666667,0.333333;0.333333,0.666667; 1.666667,0.666667 +- 0.666667,0.333333;0.333333,0.333333"

    Scenario: a measurement without noise of what is already certain fails
        Given the Kalman model
            | transition        | 1 |
            | transition noise  | 0 |
            | measurement       | 1 |
            | measurement noise | 0 |
        Then filtering "1" from "0" with a covariance of "0" should fail with "a measurement must have noise"
