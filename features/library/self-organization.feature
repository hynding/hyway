@typescript @rust
Feature: Self-organization
    Nodes that move to where the samples are. Samples are parted by semicolons.

    Rule: learning vector quantization finds prototypes for labels

        Scenario: a sample pulls a prototype with its label
            Given the training set
                | x | label |
                | 0 | low   |
                | 2 | low   |
                | 9 | high  |
            And the random numbers "0"
            And the options
                | learning rate | 0.5 |
                | epoch count   | 1   |
            When I learn prototypes
            Then the prototypes should be "low 0.833333;high 9"

        Scenario: a sample pushes a prototype without its label away
            Given the training set
                | x  | label |
                | 0  | low   |
                | 4  | high  |
                | 10 | high  |
            And the random numbers "0,0.9,0"
            And the options
                | learning rate | 0.5 |
                | epoch count   | 1   |
            When I learn prototypes
            Then the prototypes should be "low -1.666667;high 10"

        Scenario: a label can have more than one prototype, as far as it has samples
            Given the training set
                | x | label |
                | 0 | a     |
                | 5 | b     |
                | 9 | a     |
            And the random numbers "0"
            And the options
                | prototypes per label | 2 |
                | epoch count          | 0 |
            When I learn prototypes
            Then the prototypes should be "a 0;a 9;b 5"

        Scenario: prototypes tell labels as the nearest neighbour does
            Given the training set
                | x | y | label |
                | 0 | 0 | a     |
                | 1 | 0 | a     |
                | 0 | 1 | a     |
                | 8 | 8 | b     |
                | 9 | 8 | b     |
                | 8 | 9 | b     |
            And a seeded random with seed 3
            When I learn prototypes
            Then the prototypes should give "a;b" for "2,2;7,7"

        Scenario Outline: unusable options fail
            Given the training set
                | x | label |
                | 0 | a     |
            And the options
                | <option> | <value> |
            Then learning prototypes should fail with "<message>"

            Examples:
                | option               | value | message                                                   |
                | prototypes per label | 0     | prototypes per label must be a whole number of at least 1 |
                | learning rate        | 2     | learning rate must be between 0 and 1                     |

    Rule: a growing map spreads over the samples

        Scenario: it starts from four nodes, which move towards the samples near them
            Given the random numbers "0,0.9,0.9,0.9"
            And the options
                | spread factor         | 0.1 |
                | learning rate         | 0.5 |
                | growing epoch count   | 1   |
                | smoothing epoch count | 0   |
            When I grow a map over "0;1"
            Then the map should be "0,0 0.1875;1,0 0.875;0,1 0.875;1,1 1"

        Scenario: it covers samples that lie apart
            Given a seeded random with seed 6
            And the options
                | spread factor | 0.97 |
                | learning rate | 0.5  |
            When I grow a map over "0,0;0,1;1,0;1,1;0.5,0.5"
            Then the map should have more than 4 nodes
            And every sample of "0,0;0,1;1,0;1,1;0.5,0.5" should be less than 0.3 from a node

        Scenario: a low spread factor keeps it small
            Given a seeded random with seed 6
            And the options
                | spread factor | 0.0001 |
            When I grow a map over "0,0;0,1;1,0;1,1;0.5,0.5"
            Then the map should have 4 nodes

        Scenario Outline: unusable options fail
            Given the options
                | <option> | <value> |
            Then growing a map over "<samples>" should fail with "<message>"

            Examples:
                | samples | option        | value | message                                   |
                | 1       | spread factor | 0     | spread factor must be above 0 and below 1 |
                | 1       | spread factor | 1     | spread factor must be above 0 and below 1 |
                | 1       | learning rate | -1    | learning rate must be between 0 and 1     |
                |         | learning rate | 0     | samples must not be empty                 |

    Rule: a point between two others is a share of the way from one to the other

        Scenario Outline: it can go beyond them too
            Then the point <share> of the way from "0,4" to "2,0" should be "<point>"

            Examples:
                | share | point |
                | 0     | 0,4   |
                | 0.5   | 1,2   |
                | 2     | 4,-4  |
                | -1    | -2,8  |

        Scenario: points of different sizes have none between them
            Then the point 0.5 of the way from "0" to "2,0" should fail with "points must have the same number of coordinates"
