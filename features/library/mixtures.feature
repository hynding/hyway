@typescript @rust
Feature: Mixtures
    Samples and the means of the parts are parted by semicolons.

    Scenario: two bells on a line are told apart
        Given the random numbers "0,0.5"
        And the options
            | part count | 2 |
        When I find a Gaussian mixture of "0;1;2;10;11;12"
        Then the shares should be "0.5,0.5"
        And the means of the parts should be "1;11"
        And the covariances of the parts should be "0.666668;0.666668"
        And the sample "1" should belong to the parts by "1,0"
        And the sample "6" should belong to the parts by "0.5,0.5"

    Scenario: a part is as long and tilted as its samples
        Given the random numbers "0"
        And the options
            | part count | 1 |
        When I find a Gaussian mixture of "0,0;1,2;2,4;3,6"
        Then the means of the parts should be "1.5,3"
        And the covariances of the parts should be "1.250001,2.5,2.5,5.000001"

    Scenario: samples between two bells belong a little to each
        Given the random numbers "0,0.9"
        And the options
            | part count | 2 |
            | max rounds | 1 |
        When I find a Gaussian mixture of "0;2;3;5"
        Then the shares should be "0.5,0.5"
        And the means of the parts should be "1.092595;3.907405"

    Scenario: a part that is left without samples stays where it is
        Given the random numbers "0"
        And the options
            | part count | 2 |
        When I find a Gaussian mixture of "3;3"
        Then the shares should be "1,0"
        And the means of the parts should be "3;3"

    Scenario Outline: unusable options fail
        Given the random numbers "0"
        And the options
            | part count | <part count> |
        Then finding a Gaussian mixture of "1;2" should fail with "<message>"

        Examples:
            | part count | message                                         |
            | 0          | part count must be a whole number of at least 1 |
            | 3          | cluster count must be between 1 and 2           |

    Scenario: a sample with another number of features fails
        Given the random numbers "0"
        And the options
            | part count | 1 |
        When I find a Gaussian mixture of "1;2"
        Then telling where the sample "1,2" belongs should fail with "sample must have as many features as the mixture"
