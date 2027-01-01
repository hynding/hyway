@typescript @rust
Feature: Optimization

    Ways to make something cost as little as possible. A bowl costs the square of the distance to its
    lowest point. Numbers are rounded to 6 places. Seeded scenarios use each language's own seeded
    random, so they only check what any seed gives.

    Rule: gradient descent goes down the slope

        Background:
            Given a bowl with its lowest point at "3,-1"

        Scenario Outline: <why>
            Given the options
                | learning rate | <rate>     |
                | momentum      | <momentum> |
                | max steps     | <steps>    |
            When I descend the bowl from "0,0"
            Then the descent should end at "<end>"

            Examples:
                | rate | momentum | steps | end                             | why                                               |
                | 0.25 | 0        | 0     | 0,0 after 0 steps, not settled  | no steps go nowhere                               |
                | 0.25 | 0        | 1     | 1.5,-0.5 after 1 steps, not settled | a step goes as far as the slope and rate say  |
                | 0.25 | 0.5      | 2     | 3,-1 after 2 steps, not settled | momentum keeps some of the last step              |
                | 0.5  | 0        | 9     | 3,-1 after 1 steps, settled     | the descent ends where the ground is level        |

        Scenario: the defaults find the bottom of a bowl
            When I descend the bowl from "10,10"
            Then the descent should have settled at "3,-1"

        Scenario Outline: a descent fails on unusable options
            Given the options
                | <option> | <value> |
            Then descending the bowl from "0,0" should fail with "<message>"

            Examples:
                | option        | value | message                          |
                | learning rate | 0     | learning rate must be above 0    |
                | momentum      | 1.5   | momentum must be between 0 and 1 |

        Scenario: a slope of another length than the point fails
            Then descending the bowl from "0,0,0" should fail with "the gradient must have as many numbers as the point"

    Rule: stochastic gradient descent goes down the slope of a few samples at a time

        Each sample pulls the point to where it is, by the slope of the square of the distance.

        Scenario Outline: <why>
            Given the options
                | learning rate | 0.25    |
                | epoch count   | <epochs> |
                | batch size    | <batch> |
            And the random numbers "0"
            When I descend to the samples "2;4;12" from "0"
            Then the descent should end at "<end>"

            Examples:
                | epochs | batch | end      | why                                                  |
                | 1      | 3     | 3        | a batch of every sample goes half way to their mean  |
                | 1      | 1     | 4.5      | a batch of one goes to one sample after another      |
                | 1      | 2     | 3        | the last batch may be smaller                        |
                | 0      | 1     | 0        | no epochs go nowhere                                 |

        Scenario Outline: a stochastic descent fails on unusable options
            Given the options
                | <option> | 0 |
            Then descending to the samples "<samples>" from "0" should fail with "<message>"

            Examples:
                | option        | samples | message                                          |
                | learning rate | 1;2     | learning rate must be above 0                    |
                | batch size    | 1;2     | batch size must be a whole number of at least 1  |
                | momentum      |         | sample count must be a whole number of at least 1 |

    Rule: simulated annealing may climb before it settles

        The state is a place in a row of costs. A random number below 0.5 looks left and another right.

        Background:
            Given the row of costs "3,1,4,2,0"

        Scenario: without heat it is hill climbing, and stays in the nearest valley
            Given the options
                | start temperature | 0  |
                | step count        | 50 |
            And a seeded random with seed 3
            When I anneal from place 0
            Then the best state should be "1" at a cost of 1

        Scenario: heat takes it over the hill to a lower valley
            Given the options
                | start temperature | 10 |
                | step count        | 4  |
            And the random numbers "0.9,0.9,0.1,0.9,0.9"
            When I anneal from place 0
            Then the best state should be "4" at a cost of 0

        Scenario: the best state counts, not the last one
            Given the options
                | start temperature | 100 |
                | cooling rate      | 1   |
                | step count        | 2   |
            And the random numbers "0.9,0.9,0.1"
            When I anneal from place 0
            Then the best state should be "1" at a cost of 1

        Scenario Outline: annealing fails on unusable options
            Given the options
                | <option> | <value> |
            And the random numbers "0"
            Then annealing from place 0 should fail with "<message>"

            Examples:
                | option       | value | message                              |
                | cooling rate | 2     | cooling rate must be between 0 and 1 |

    Rule: a genetic algorithm breeds cheaper genomes from cheap ones

        A genome is a row of 0s and 1s, and each 0 costs 1. A child has the first half of one parent and
        the second half of the other, and a mutant has one place turned over.

        Scenario: a generation keeps the elite and breeds the rest from tournament winners
            Given the options
                | population size  | 3 |
                | generation count | 1 |
                | elite count      | 1 |
                | tournament size  | 1 |
                | mutation rate    | 0 |
            And the random numbers "0,0,0.9,0.9,0.9,0.9,0,0,0.9,0,0,0,0,0.5,0,0.9,0.5"
            When I breed genomes of 4
            Then the population should be "0011 1000 0000"

        Scenario: enough generations find the best genome
            Given a seeded random with seed 11
            When I breed genomes of 12
            Then the best genome should be "111111111111"

        Scenario Outline: breeding fails on unusable options
            Given the options
                | <option> | <value> |
            And the random numbers "0"
            Then breeding genomes of 4 should fail with "<message>"

            Examples:
                | option          | value | message                                               |
                | population size | 0     | population size must be a whole number of at least 1  |
                | elite count     | 51    | elite count must be between 0 and 50                  |
                | tournament size | 0     | tournament size must be a whole number of at least 1  |
                | mutation rate   | 1.1   | mutation rate must be between 0 and 1                 |

    Rule: a particle swarm looks for the lowest point together

        Background:
            Given a bowl with its lowest point at "3,-1"

        Scenario: particles are pulled to the best points found
            Given the options
                | particle count  | 2   |
                | iteration count | 1   |
                | inertia         | 0.5 |
                | own pull        | 1   |
                | swarm pull      | 1   |
            And the random numbers "0,0.5,0.5,0.75,0.5"
            When I let a swarm settle between "-4,-4" and "4,4"
            Then the swarm's particles should be at "-4,1 0,2"
            And the swarm's best point should be "0,2" at a cost of 18

        Scenario: a swarm finds the bottom of a bowl
            Given a seeded random with seed 2
            When I let a swarm settle between "-10,-10" and "10,10"
            Then the swarm's best point should be near "3,-1"

        Scenario: a particle stops at the bounds
            Given a seeded random with seed 2
            When I let a swarm settle between "-1,-2" and "1,2"
            Then the swarm's best point should be near "1,-1"

        Scenario Outline: a swarm fails on unusable bounds
            Given the random numbers "0"
            Then letting a swarm settle between "<lows>" and "<highs>" should fail with "<message>"

            Examples:
                | lows | highs | message                                  |
                | 0,0  | 1     | lows and highs must have the same length |
                | 0,2  | 1,1   | every low must be at most its high       |

        Scenario: a swarm without particles fails
            Given the options
                | particle count | 0 |
            And the random numbers "0"
            Then letting a swarm settle between "0,0" and "1,1" should fail with "particle count must be a whole number of at least 1"
