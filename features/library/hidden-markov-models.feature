@typescript @rust
Feature: Hidden Markov models
    A model has a start row, a row of transitions per state and a row of emissions per state. Rows are
    parted by semicolons. Observations are the symbols seen, one after another.

    Background:
        Given the hidden Markov model
            | start       | 0.6,0.4                 |
            | transitions | 0.7,0.3;0.4,0.6         |
            | emissions   | 0.5,0.4,0.1;0.1,0.3,0.6 |

    Rule: the likeliest states are one way through all observations

        Scenario Outline: each state is likely by what comes before and after it
            Then the likeliest states behind "<observations>" should be "<states>"

            Examples:
                | observations | states |
                | 0,1,2        | 0,0,1  |
                | 2,2,0        | 1,1,0  |
                | 1            | 0      |
                |              |        |

        Scenario: observations the model cannot show have no states
            Given the hidden Markov model
                | start       | 1,0     |
                | transitions | 1,0;0,1 |
                | emissions   | 1,0;0,1 |
            Then the likeliest states behind "0,1" should be "none"

    Rule: state probabilities say how likely each state is at each time

        Scenario: rain behind umbrellas
            Given the hidden Markov model
                | start       | 0.5,0.5         |
                | transitions | 0.7,0.3;0.3,0.7 |
                | emissions   | 0.9,0.1;0.2,0.8 |
            When I find the state probabilities behind "0,0,1,0,0"
            Then the chances should be "0.867339,0.132661;0.820419,0.179581;0.307484,0.692516;0.820419,0.179581;0.867339,0.132661"

        Scenario: the log likelihood adds up every way through the states
            When I find the state probabilities behind "0,1,2"
            Then the log likelihood should be -3.316489

        Scenario: observations the model cannot show have no chances
            Given the hidden Markov model
                | start       | 1,0     |
                | transitions | 1,0;0,1 |
                | emissions   | 1,0;0,1 |
            When I find the state probabilities behind "0,1"
            Then the chances should be "none"

    Rule: Baum-Welch learns a model from observations

        Scenario: a round makes the observations likelier
            Given the options
                | max rounds | 1 |
            When I learn a hidden Markov model from "0,1,2"
            And I find the state probabilities behind "0,1,2"
            Then the log likelihood should be -2.708301
            And the learnt model should not be settled

        Scenario: it finds the rule behind what alternates
            Given the options
                | max rounds | 200 |
            When I learn a hidden Markov model from "0,1,0,1,0,1;1,0,1,0"
            Then the learnt transitions should be "0,1;1,0"
            And the learnt model should be settled

        Scenario: a state that is never met keeps its chances
            Given the hidden Markov model
                | start       | 1,0         |
                | transitions | 1,0;0.3,0.7 |
                | emissions   | 0.5,0.5;1,0 |
            When I learn a hidden Markov model from "0,0,0,1"
            Then the learnt transitions should be "1,0;0.3,0.7"

        Scenario Outline: sequences it cannot learn from fail
            Given the hidden Markov model
                | start       | 1,0     |
                | transitions | 1,0;0,1 |
                | emissions   | 1,0;0,1 |
            Then learning a hidden Markov model from "<sequences>" should fail with "<message>"

            Examples:
                | sequences | message                                   |
                | 0,1       | the model cannot show these observations  |
                | 0,2       | observations must be symbols of the model |
                |           | sequences must not be empty               |
                | 0;;0      | sequences must not be empty               |
