@typescript @rust
Feature: Neural networks
    Weights are told neuron by neuron: its bias first, then a weight for each neuron it listens to.

    Rule: a dense network goes from layer to layer

        Background:
            Given the dense network
                | layer sizes       | 2,2,1              |
                | hidden activation | relu               |
                | output activation | identity           |
                | weights           | 0,1,1,1,-1,2,1,2,3 |

        Scenario: each layer tells the next
            Then the layers should tell "1,2;3,4;19" of "1,2"

        Scenario Outline: hidden neurons bend what they are told
            Given the dense network
                | layer sizes       | 1,1,1        |
                | hidden activation | <activation> |
                | output activation | identity     |
                | weights           | 1,2,0,1      |
            Then the network output for "<sample>" should be "<output>"

            Examples:
                | activation | sample | output    |
                | relu       | 1      | 3         |
                | relu       | -1     | 0         |
                | sigmoid    | -1     | 0.268941  |
                | tanh       | -1     | -0.761594 |

        Scenario Outline: the last layer tells numbers or chances
            Given the dense network
                | layer sizes       | 1,2          |
                | hidden activation | tanh         |
                | output activation | <activation> |
                | weights           | 0,1,0,-1     |
            Then the network output for "1" should be "<output>"

            Examples:
                | activation | output            |
                | identity   | 1,-1              |
                | sigmoid    | 0.731059,0.268941 |
                | softmax    | 0.880797,0.119203 |

        Scenario: samples of the wrong size fail
            Then the network output for "1" should fail with "sample must have as many features as the network has inputs"

    Rule: backpropagation tells how the cost grows with each weight

        Scenario: the last layer's error goes back by its weights
            Given the dense network
                | layer sizes       | 2,2,1              |
                | hidden activation | relu               |
                | output activation | identity           |
                | weights           | 0,1,1,1,-1,2,1,2,3 |
            Then the network gradient for "1,2" and "18" should be "2,2,4,3,3,6,1,3,4"

        Scenario Outline: it is as steep as the cost is, whatever the layers make of their sums
            Given the dense network
                | layer sizes       | 2,3,2,2                                                                                         |
                | hidden activation | <hidden>                                                                                        |
                | output activation | <output>                                                                                        |
                | weights           | 0.1,0.5,-0.3,0.2,0.8,0.4,-0.1,-0.6,0.9,0.3,0.7,-0.2,0.5,0.1,0.4,0.6,-0.8,0,0.5,0.2,0.1,-0.4,0.3 |
            Then the network gradient for "0.5,1.5" and "1,0" should be as steep as the cost

            Examples:
                | hidden  | output   |
                | tanh    | identity |
                | sigmoid | sigmoid  |
                | relu    | softmax  |

        Scenario: a target of the wrong size fails
            Given the dense network
                | layer sizes       | 1,1      |
                | hidden activation | tanh     |
                | output activation | identity |
                | weights           | 0,1      |
            Then the network gradient for "1" and "1,2" should fail with "target must have as many numbers as the network has outputs"

        Scenario Outline: the cost is the mean over the samples
            Given the dense network
                | layer sizes       | 1,<outputs>  |
                | hidden activation | tanh         |
                | output activation | <activation> |
                | weights           | <weights>    |
            Then the network cost of "0;2" with the targets "<targets>" should be <cost>

            Examples:
                | outputs | activation | weights | targets | cost     |
                | 1       | identity   | 0,1     | 1;2     | 0.25     |
                | 1       | sigmoid    | 0,0     | 1;0     | 0.693147 |
                | 2       | softmax    | 0,0,0,0 | 1,0;0,1 | 0.693147 |

    Rule: a network learns by going down its cost

        Scenario: new weights are small and random, and new biases are 0
            Given the random numbers "0.5,1,0"
            When I make a dense network with the layer sizes "2,1"
            Then the network weights should be "0,0,1.414214"

        Scenario: it learns what no straight line can part
            Given a seeded random with seed 4
            And the options
                | learning rate | 0.1  |
                | epoch count   | 2000 |
            When I make a dense network with the layer sizes "2,4,1"
            And I train the network on "0,0;0,1;1,0;1,1" with the targets "0;1;1;0"
            Then the network cost of "0,0;0,1;1,0;1,1" with the targets "0;1;1;0" should be below 0.01

        Scenario Outline: a network needs neurons
            Then making a dense network with the layer sizes "<sizes>" should fail with "<message>"

            Examples:
                | sizes | message                                          |
                | 2     | layer count must be a whole number of at least 2 |
                | 2,0,1 | layer size must be a whole number of at least 1  |

    Rule: a recurrent network runs until it stays the same

        Scenario: two neurons hold each other up
            Given the recurrent network
                | input count  | 1               |
                | output count | 1               |
                | activation   | relu            |
                | weights      | 0,0,0.5,0,0.5,0 |
            Then the network should settle at "1.333333,0.666667" for "1"

        Scenario: neurons that egg each other on never settle
            Given the recurrent network
                | input count  | 1           |
                | output count | 1           |
                | activation   | relu        |
                | weights      | 0,0,2,0,2,0 |
            Then the network should not settle for "1"

        Scenario Outline: its errors settle as well, and tell how the cost grows with each weight
            Given the recurrent network
                | input count  | 2                                                                              |
                | hidden count | 1                                                                              |
                | output count | 1                                                                              |
                | activation   | <activation>                                                                   |
                | weights      | 0.1,0.1,0.2,-0.2,0.1,0,0.2,0.1,0.1,-0.1,0.2,0.3,-0.2,0.1,0.2,0,0.1,0.2,0.3,0.1 |
            Then the recurrent gradient for "0.5,-0.3" and "0.7" should be as steep as the cost

            Examples:
                | activation |
                | tanh       |
                | sigmoid    |

        Scenario: it learns as a dense network does
            Given a seeded random with seed 2
            And the options
                | learning rate | 0.1 |
                | epoch count   | 300 |
            When I make a recurrent network with 2 inputs, 3 hidden neurons and 1 output
            And I train the recurrent network on "1,1;1,-1;-1,1;-1,-1" with the targets "0.6;0.2;-0.2;-0.6"
            Then the recurrent network should tell about "0.6;0.2;-0.2;-0.6" of "1,1;1,-1;-1,1;-1,-1"

        Scenario: a new network is sure to settle
            Given the random numbers "1"
            When I make a recurrent network with 1 inputs, 0 hidden neurons and 1 output
            Then the recurrent weights should be "0,0.5,0.5,0,0.5,0.5"

        Scenario: samples of the wrong size fail
            Given the recurrent network
                | input count  | 1           |
                | output count | 1           |
                | activation   | tanh        |
                | weights      | 0,0,0,0,0,0 |
            Then settling for "1,2" should fail with "sample must have as many features as the network has inputs"
