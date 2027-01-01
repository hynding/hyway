@typescript @rust
Feature: Supervised learning
    Training set columns are the features in order, then the label. Samples to predict are parted by semicolons,
    and so is what a model makes of them.

    Rule: linear regression fits numbers with a weight per feature and a bias

        Scenario: it finds the line the numbers are on
            Given the training set
                | x | y | label |
                | 0 | 0 | 1     |
                | 1 | 0 | 3     |
                | 0 | 1 | 0     |
                | 1 | 1 | 2     |
            When I learn by "linear regression" and predict "2,0;0,3"
            Then the model should be "weights 2,-1 bias 1"
            And the predictions should be "5;-2"

        Scenario: a ridge keeps the weights small
            Given the training set
                | x  | label |
                | -1 | -2    |
                | 1  | 2     |
            And the options
                | ridge | 2 |
            When I learn by "linear regression" and predict "3"
            Then the model should be "weights 1 bias 0"
            And the predictions should be "3"

        Scenario: features that tell the same need a ridge
            Given the training set
                | x | y | label |
                | 1 | 2 | 1     |
                | 2 | 4 | 2     |
            Then learning by "linear regression" should fail with "the features depend on one another: give a ridge above 0"

    Rule: logistic regression gives each label a chance

        Scenario: a step goes towards the labels
            Given the training set
                | x  | label |
                | -1 | left  |
                | 1  | right |
            And the options
                | learning rate | 1 |
                | max steps     | 1 |
            When I learn by "logistic regression" and predict "1;0"
            Then the predictions should be "right;left"
            And the probabilities should be "0.268941,0.731059;0.5,0.5"

        Scenario: a penalty pulls the weights back
            Given the training set
                | x  | label |
                | -1 | left  |
                | 1  | right |
            And the options
                | learning rate | 1 |
                | max steps     | 2 |
                | penalty       | 1 |
            When I learn by "logistic regression" and predict "1"
            Then the probabilities should be "0.36868,0.63132"

        Scenario: it tells more than two labels apart
            Given the training set
                | x  | label  |
                | -2 | left   |
                | 0  | middle |
                | 2  | right  |
            When I learn by "logistic regression" and predict "-3;0;3"
            Then the predictions should be "left;middle;right"

    Rule: a support vector machine leaves the widest gap between two labels

        Scenario: the samples next to the border hold it
            Given the training set
                | x  | label |
                | -3 | left  |
                | -1 | left  |
                | 1  | right |
            When I learn by "support vector machine" and predict "-0.2;3"
            Then the model should be "-1 x 0.5; 1 x -0.5; bias 0"
            And the predictions should be "left;right"

        Scenario: a penalty limits how hard a sample pulls
            Given the training set
                | x  | label |
                | -1 | left  |
                | 1  | right |
            And the options
                | penalty | 0.1 |
            When I learn by "support vector machine" and predict "-1"
            Then the model should be "-1 x 0.1; 1 x -0.1; bias 0"

        Scenario: a radial kernel bends the border around a label
            Given the training set
                | x  | label |
                | 0  | inner |
                | -2 | outer |
                | 2  | outer |
            And the options
                | width | 1 |
            When I learn by "support vector machine" and predict "0.5;3;-3"
            Then the predictions should be "inner;outer;outer"

        Scenario: three labels are too many
            Given the training set
                | x | label |
                | 1 | a     |
                | 2 | b     |
                | 3 | c     |
            Then learning by "support vector machine" should fail with "a support vector machine needs exactly two labels"

        Scenario: one label is too few
            Given the training set
                | x | label |
                | 1 | a     |
            Then learning by "support vector machine" should fail with "a support vector machine needs exactly two labels"

    Rule: the nearest neighbours vote

        Background:
            Given the training set
                | x | label |
                | 0 | a     |
                | 1 | a     |
                | 5 | b     |
                | 6 | b     |

        Scenario Outline: most of the nearest decide, and the very nearest of equally many
            Given the options
                | count | <count> |
            When I learn by "nearest neighbours" and predict "2;3.4"
            Then the predictions should be "<predictions>"

            Examples:
                | count | predictions |
                | 1     | a;b         |
                | 2     | a;b         |
                | 3     | a;b         |
                | 9     | a;b         |

        Scenario: no neighbours fail
            Given the options
                | count | 0 |
            Then learning by "nearest neighbours" should fail with "count must be a whole number of at least 1"

    Rule: naive Bayes knows what is usual for each label

        Background:
            Given the training set
                | x | label |
                | 0 | a     |
                | 2 | a     |
                | 4 | b     |
                | 6 | b     |

        Scenario: a sample is likely in the class it is usual for
            When I learn by "naive bayes" and predict "2;3;9"
            Then the predictions should be "a;a;b"
            And the probabilities should be "0.982014,0.017986;0.5,0.5;0,1"

        Scenario: a sample with too many features fails
            Then learning by "naive bayes" and predicting "1,2" should fail with "sample must have as many features as the training set"

    Rule: a regression tree splits numbers until they are alike

        Scenario Outline: each leaf has the mean of its samples
            Given the training set
                | x | label |
                | 1 | 1     |
                | 2 | 1     |
                | 3 | 5     |
                | 4 | 7     |
            And the options
                | max depth | <max depth> |
            When I learn by "regression tree" and predict "0;9"
            Then the model should be "<tree>"
            And the predictions should be "<predictions>"

            Examples:
                | max depth | tree                                  | predictions |
                | 10        | (f0 <= 2.5 ? 1 : (f0 <= 3.5 ? 5 : 7)) | 1;7         |
                | 1         | (f0 <= 2.5 ? 1 : 6)                   | 1;6         |
                | 0         | 3.5                                   | 3.5;3.5     |

    Rule: boosted trees put right what those before them got wrong

        Scenario Outline: AdaBoost tells apart what one split cannot
            Given the training set
                | x | label |
                | 1 | a     |
                | 2 | b     |
                | 3 | a     |
            And the options
                | tree count | <tree count> |
            When I learn by "ada boost" and predict "1;2;3"
            Then the model should be "<trees>"
            And the predictions should be "<predictions>"

            Examples:
                | tree count | predictions | trees                                                                                       |
                | 1          | a;b;b       | (f0 <= 1.5 ? a : b) x 0.693147                                                              |
                | 3          | a;b;a       | (f0 <= 1.5 ? a : b) x 0.693147; (f0 <= 2.5 ? a : a) x 1.098612; (f0 <= 2.5 ? b : a) x 1.609438 |

        Scenario: AdaBoost stops at a tree that is never wrong
            Given the training set
                | x | label |
                | 1 | a     |
                | 2 | b     |
            When I learn by "ada boost" and predict "1;2"
            Then the model should be "(f0 <= 1.5 ? a : b) x 23.025851"
            And the predictions should be "a;b"

        Scenario: AdaBoost keeps its only tree when that is no better than a guess
            Given the training set
                | x | label |
                | 1 | a     |
                | 1 | b     |
            When I learn by "ada boost" and predict "1"
            Then the model should be "a x 1"

        Scenario: AdaBoost stops before a tree that is no better than a guess
            Given the training set
                | x | y | label |
                | 1 | 0 | a     |
                | 1 | 0 | a     |
                | 1 | 0 | b     |
            When I learn by "ada boost" and predict "1,0"
            Then the model should be "a x 0.693147"

        Scenario Outline: gradient boosting goes a share of the way with each tree
            Given the training set
                | x | label |
                | 1 | 0     |
                | 2 | 10    |
            And the options
                | learning rate | 0.5          |
                | tree count    | <tree count> |
            When I learn by "gradient boosting" and predict "1;2"
            Then the predictions should be "<predictions>"

            Examples:
                | tree count | predictions |
                | 1          | 2.5;7.5     |
                | 2          | 1.25;8.75   |

    Scenario Outline: learning fails on unusable options
        Given the training set
            | x | label |
            | 1 | 1     |
            | 2 | 2     |
        And the options
            | <option> | <value> |
        Then learning by "<method>" should fail with "<message>"

        Examples:
            | method                 | option        | value | message                                          |
            | linear regression      | ridge         | -1    | ridge must be between 0 and Infinity             |
            | logistic regression    | penalty       | -1    | penalty must be between 0 and Infinity           |
            | logistic regression    | learning rate | 0     | learning rate must be above 0                    |
            | support vector machine | penalty       | 0     | penalty must be above 0                          |
            | support vector machine | width         | 0     | width must be above 0                            |
            | ada boost              | tree count    | 0     | tree count must be a whole number of at least 1  |
            | gradient boosting      | tree count    | 0     | tree count must be a whole number of at least 1  |
            | gradient boosting      | learning rate | 0     | learning rate must be above 0                    |

    Scenario Outline: learning fails on a training set with an extra label
        Given the training set
            | x | label |
            | 1 | 1     |
        And the training set has an extra label
        Then learning by "<method>" should fail with "samples and labels must have the same length"

        Examples:
            | method                 |
            | linear regression      |
            | logistic regression    |
            | support vector machine |
            | nearest neighbours     |
            | naive bayes            |
            | regression tree        |
            | ada boost              |
            | gradient boosting      |
