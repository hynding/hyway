@typescript @rust
Feature: Reinforcement learning
    The world is a row of places. Action 0 goes a place back and action 1 a place on, from place 0. Reaching
    the last place gives a reward of 1 and ends the episode. Rows of numbers have one per action, and are
    parted by semicolons, a row per place before the last.

    Rule: value iteration works out what actions are worth

        Scenario: a reward is worth less the later it comes
            Given a row of 4 places
            And the options
                | discount | 0.5 |
            When I learn to act by "value iteration"
            Then the action values should be "0.125,0.25;0.125,0.5;0.25,1"
            And the best actions should be "1,1,1"

        Scenario: a slip makes an action worth less
            Given a row of 2 places where 0.2 of the steps slip
            And the options
                | discount | 0.5 |
            When I learn to act by "value iteration"
            Then the action values should be "0.444444,0.888889"

        Scenario Outline: each round looks one step further ahead
            Given a row of 4 places
            And the options
                | discount   | 0.5      |
                | max rounds | <rounds> |
            When I learn to act by "value iteration"
            Then the action values should be "<action values>"

            Examples:
                | rounds | action values        |
                | 0      | 0,0;0,0;0,0          |
                | 1      | 0,0;0,0;0,1          |
                | 2      | 0,0;0,0.5;0,1        |

    Rule: Q-learning tries actions out

        Scenario Outline: what is known of a place reaches the place before it an episode later
            Given a row of 3 places
            And the random numbers "0,0.9,0"
            And the options
                | episode count    | <episodes> |
                | discount         | 0.5        |
                | learning rate    | 0.5        |
                | exploration rate | 1          |
            When I learn to act by "q learning"
            Then the action values should be "<action values>"

            Examples:
                | episodes | action values  |
                | 0        | 0,0;0,0        |
                | 1        | 0,0;0,0.5      |
                | 2        | 0,0.125;0,0.75 |

        Scenario: it takes the best action known when it does not explore
            Given a row of 2 places
            And the random numbers "0.5"
            And the options
                | episode count    | 1   |
                | max steps        | 3   |
                | exploration rate | 0.1 |
            When I learn to act by "q learning"
            Then the action values should be "0,0"

    Rule: policy gradient prefers the actions that reward followed

        Scenario: an episode raises every action in it
            Given a row of 3 places
            And the random numbers "0.9,0"
            And the options
                | episode count | 1   |
                | discount      | 0.5 |
                | learning rate | 1   |
            When I learn to act by "policy gradient"
            Then the preferences should be "-0.25,0.25;-0.5,0.5"

    Rule: actor-critic prefers what was better than expected

        Scenario: the actor learns from the critic's surprise
            Given a row of 3 places
            And the random numbers "0.9,0"
            And the options
                | episode count        | 2   |
                | discount             | 0.5 |
                | learning rate        | 1   |
                | critic learning rate | 0.5 |
            When I learn to act by "actor critic"
            Then the preferences should be "-0.125,0.125;-0.634471,0.634471"
            And the state values should be "0.125,0.75"

    Scenario Outline: every method finds the way in a world that slips
        Given a row of 5 places where 0.1 of the steps slip
        And a seeded random with seed 3
        And the options
            | exploration rate | 0.5 |
        When I learn to act by "<method>"
        Then the best actions should be "1,1,1,1"

        Examples:
            | method          |
            | value iteration |
            | q learning      |
            | policy gradient |
            | actor critic    |

    Scenario Outline: unusable options fail
        Given a row of 3 places
        And a seeded random with seed 1
        And the options
            | <option> | <value> |
        Then learning to act by "<method>" should fail with "<message>"

        Examples:
            | method          | option               | value | message                                |
            | value iteration | discount             | 2     | discount must be between 0 and 1       |
            | q learning      | discount             | -1    | discount must be between 0 and 1       |
            | q learning      | exploration rate     | 2     | exploration rate must be between 0 and 1 |
            | policy gradient | learning rate        | 0     | learning rate must be above 0          |
            | actor critic    | critic learning rate | 0     | critic learning rate must be above 0   |

    Scenario: an action that leads nowhere fails
        Given a row of 3 places where no step is possible
        And a seeded random with seed 1
        Then learning to act by "q learning" should fail with "an action must have a possible outcome"
