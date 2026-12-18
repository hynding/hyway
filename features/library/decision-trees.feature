@typescript @rust
Feature: Decision trees
    A decision tree is written "(f<feature> <= <threshold> ? <at or below> : <above>)", with a leaf written as its label.
    Training set columns are the features in order, then the label.

    Scenario Outline: gini impurity is the chance that two labels drawn with replacement differ
        Then the gini impurity of "<labels>" should be about <impurity>

        Examples:
            | labels  | impurity           |
            | a,a,b,b | 0.5                |
            | a,a,a   | 0                  |
            | a,b,c   | 0.6666666666666667 |
            |         | 0                  |

    Scenario: a tree splits at the midpoint that separates the labels
        Given the training set
            | size | weight | label |
            | 1    | 5      | small |
            | 2    | 3      | small |
            | 4    | 4      | big   |
            | 6    | 1      | big   |
        When I grow a decision tree
        Then the decision tree should be "(f0 <= 3 ? small : big)"
        And the decision tree should predict "small" for "2.9,9"
        And the decision tree should predict "big" for "3.1,0"

    Scenario: a training set with one label is a single leaf
        Given the training set
            | size | label |
            | 1    | a     |
            | 2    | a     |
        When I grow a decision tree
        Then the decision tree should be "a"

    Scenario: a node stays a leaf when no split lowers its impurity, and a tie goes to the first label
        Given the training set
            | x | y | label     |
            | 0 | 0 | same      |
            | 0 | 1 | different |
            | 1 | 0 | different |
            | 1 | 1 | same      |
        When I grow a decision tree
        Then the decision tree should be "same"

    Scenario Outline: depth and node size limit how far a tree grows
        Given the training set
            | x | label |
            | 1 | a     |
            | 2 | a     |
            | 3 | b     |
            | 4 | c     |
        And the options
            | <option> | <value> |
        When I grow a decision tree
        Then the decision tree should be "<tree>"

        Examples:
            | option            | value | tree                                 |
            | max depth         | 10    | (f0 <= 2.5 ? a : (f0 <= 3.5 ? b : c)) |
            | max depth         | 1     | (f0 <= 2.5 ? a : b)                  |
            | max depth         | 0     | a                                    |
            | min samples split | 3     | (f0 <= 2.5 ? a : b)                  |

    Scenario Outline: a feature count below the number of features tries a random subset at each split
        Given the training set
            | x | y | label |
            | 1 | 9 | a     |
            | 2 | 8 | a     |
            | 3 | 2 | b     |
            | 4 | 1 | b     |
        And the options
            | feature count | 1 |
        And the random numbers "<randoms>"
        When I grow a decision tree
        Then the decision tree should be "<tree>"

        Examples:
            | randoms | tree                |
            | 0       | (f0 <= 2.5 ? a : b) |
            | 0.99    | (f1 <= 5 ? b : a)   |

    Scenario Outline: growing a tree fails on an unusable training set or options
        Given the training set
            | x | label |
            | 1 | a     |
            | 2 | b     |
        And the options
            | <option> | <value> |
        Then growing a decision tree should fail with "<message>"

        Examples:
            | option            | value | message                                                    |
            | min samples split | 1     | min samples split must be a whole number of at least 2     |
            | feature count     | 0     | feature count must be between 1 and the number of features |
            | feature count     | 2     | feature count must be between 1 and the number of features |

    Scenario: growing a tree on no samples fails
        Given the training set
            | x | label |
        Then growing a decision tree should fail with "samples must not be empty"

    Scenario: growing a tree on samples without features fails
        Given the training set
            | label |
            | a     |
        Then growing a decision tree should fail with "samples must have at least one feature"

    Scenario: growing a tree with more labels than samples fails
        Given the training set
            | x | label |
            | 1 | a     |
        And the training set has an extra label
        Then growing a decision tree should fail with "samples and labels must have the same length"

    Scenario: growing a tree on samples with different numbers of features fails
        Given the training set
            | x | y | label |
            | 1 | 1 | a     |
        And a sample with one feature too few
        Then growing a decision tree should fail with "every sample must have the same number of features"

    Scenario: predicting for a sample without the split's feature fails
        Given the training set
            | x | y | label |
            | 1 | 1 | a     |
            | 1 | 2 | b     |
        When I grow a decision tree
        Then predicting with the decision tree for "1" should fail with "sample has too few features"
