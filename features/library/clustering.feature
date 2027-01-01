@typescript @rust
Feature: Clustering
    Samples are parted by semicolons. Each sample's cluster is a number, in the order of the samples.

    Rule: k-means puts samples around centers

        Scenario: centers move to the middle of their samples until nothing changes
            Given the random numbers "0,0.5"
            And the options
                | cluster count | 2 |
            When I group "0;1;10;11" by "k means"
            Then the clusters should be "0,0,1,1"
            And the centers should be "0.5;10.5"
            And the clusters should cost 1

        Scenario: a round moves the centers once
            Given the random numbers "0,0"
            And the options
                | cluster count | 2 |
                | max rounds    | 1 |
            When I group "0;1;10;11" by "k means"
            Then the clusters should be "0,0,1,1"
            And the centers should be "0;7.333333"

        Scenario: no rounds leave the first centers
            Given the random numbers "0,0"
            And the options
                | cluster count | 2 |
                | max rounds    | 0 |
            When I group "0;1;10;11" by "k means"
            Then the clusters should be "0,1,1,1"
            And the centers should be "0;1"

        Scenario: with fewer places than clusters a center is left without samples
            Given the random numbers "0"
            And the options
                | cluster count | 2 |
            When I group "3,4;3,4" by "k means"
            Then the clusters should be "0,0"
            And the centers should be "3,4;3,4"

        Scenario Outline: unusable options fail
            Given the random numbers "0"
            And the options
                | cluster count | <cluster count> |
            Then grouping "0;1" by "k means" should fail with "<message>"

            Examples:
                | cluster count | message                                            |
                | 0             | cluster count must be a whole number of at least 1 |
                | 3             | cluster count must be between 1 and 2              |

    Rule: density clusters are crowds of any shape

        Scenario Outline: a crowd grows from sample to sample that has enough around it
            Given the options
                | radius      | <radius>      |
                | min samples | <min samples> |
            When I group "0;1;2;3;10;20;21;22" by "density"
            Then the clusters should be "<clusters>"

            Examples:
                | radius | min samples | clusters                  |
                | 1      | 3           | 0,0,0,0,none,1,1,1        |
                | 1      | 1           | 0,0,0,0,1,2,2,2           |
                | 7      | 2           | 0,0,0,0,0,1,1,1           |
                | 0.5    | 2           | none,none,none,none,none,none,none,none |

        Scenario: a sample on the edge of two crowds belongs to the first
            Given the options
                | radius      | 1 |
                | min samples | 4 |
            When I group "0;0.5;1;2;3;3.5;4" by "density"
            Then the clusters should be "0,0,0,0,1,1,1"

        Scenario Outline: unusable options fail
            Given the options
                | radius      | <radius>      |
                | min samples | <min samples> |
            Then grouping "0;1" by "density" should fail with "<message>"

            Examples:
                | radius | min samples | message                                          |
                | 0      | 1           | radius must be above 0                           |
                | 1      | 0           | min samples must be a whole number of at least 1 |

    Rule: cluster merges join the two nearest clusters until one is left
        A merge is written as its two clusters, how far apart they were and how many samples they make.

        Scenario Outline: the linkage says what is near
            When I merge the clusters of "0;1;3;7" by "<linkage>" linkage
            Then the merges should be "<merges>"

            Examples:
                | linkage  | merges                         |
                | single   | 0+1 1 2; 2+4 2 3; 3+5 4 4      |
                | complete | 0+1 1 2; 2+4 3 3; 3+5 7 4      |
                | average  | 0+1 1 2; 2+4 2.5 3; 3+5 5.666667 4 |

        Scenario: clusters merge with clusters
            When I merge the clusters of "0;10;1;12" by "average" linkage
            Then the merges should be "0+2 1 2; 1+3 2 2; 4+5 10.5 4"

        Scenario Outline: merges are cut off at a number of clusters
            When I merge the clusters of "0;10;1;12" by "average" linkage
            And I keep <cluster count> clusters
            Then the clusters should be "<clusters>"

            Examples:
                | cluster count | clusters |
                | 1             | 0,0,0,0  |
                | 2             | 0,1,0,1  |
                | 3             | 0,1,0,2  |
                | 4             | 0,1,2,3  |

        Scenario: one sample is one cluster
            When I merge the clusters of "5" by "single" linkage
            And I keep 1 clusters
            Then the clusters should be "0"

        Scenario Outline: more clusters than samples, or none, cannot be kept
            When I merge the clusters of "0;1" by "single" linkage
            Then keeping <cluster count> clusters should fail with "<message>"

            Examples:
                | cluster count | message                                            |
                | 0             | cluster count must be a whole number of at least 1 |
                | 3             | cluster count must be between 1 and 2              |
