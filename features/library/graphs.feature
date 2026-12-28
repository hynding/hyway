@typescript @rust
Feature: Graphs

    Rule: The shortest steps lead from the start to a goal through a graph of numbered nodes

        A table's rows are the nodes and its columns the steps: each cell is the node that step leads
        to, or the node itself when it leads nowhere.

        Background:
            Given the next nodes
                | 1 | 2 | 0 |
                | 3 | 1 | 0 |
                | 4 | 3 | 2 |
                | 3 | 5 | 1 |
                | 5 | 4 | 4 |
                | 5 | 5 | 5 |
                | 0 | 6 | 6 |

        Scenario Outline: the shortest steps are the fewest that reach the goal
            When I find the shortest steps from <start> to <goal>
            Then the shortest steps should be "<steps>"

            Examples:
                | start | goal | steps |
                | 0     | 1    | 0     |
                | 0     | 4    | 1,0   |
                | 3     | 0    | 2,2   |
                | 6     | 2    | 0,1   |

        Scenario: of two equally short ways the one with the lower step first wins
            When I find the shortest steps from 0 to 3
            Then the shortest steps should be "0,0"
            When I find the shortest steps from 0 to 5
            Then the shortest steps should be "0,0,1"

        Scenario: a start that is a goal needs no steps
            When I find the shortest steps from 2 to 2
            Then the shortest steps should be ""

        Scenario: a goal that cannot be reached has no steps
            When I find the shortest steps from 5 to 0
            Then the shortest steps should be "none"

        Scenario: a start outside the graph fails
            Then finding the shortest steps from 7 to 0 should fail with "node 7 is outside a graph of 7 nodes"

        Scenario: a step that leads outside the graph fails
            Given the next nodes
                | 1 |
                | 9 |
            Then finding the shortest steps from 0 to 5 should fail with "node 9 is outside a graph of 2 nodes"

    Rule: The depth first steps follow each step as far as it leads before the next is tried

        Background:
            Given the next nodes
                | 1 | 2 | 0 |
                | 3 | 1 | 0 |
                | 4 | 3 | 2 |
                | 3 | 5 | 1 |
                | 5 | 4 | 4 |
                | 5 | 5 | 5 |

        Scenario Outline: <why>
            When I search depth first from <start> to <goal> through at most <most> nodes
            Then the depth first steps should be "<steps>"

            Examples:
                | why                                             | start | goal | most | steps |
                | the first steps lead to the goal                | 0     | 5    | 9    | 0,0,1 |
                | a dead end leads back to the next step          | 0     | 4    | 9    | 1,0   |
                | the search ends at the most nodes it may see    | 0     | 4    | 4    | none  |
                | a goal is not one of the nodes that are counted | 0     | 4    | 5    | 1,0   |
                | a start that is a goal needs no steps           | 3     | 3    | 1    |       |
                | a goal that cannot be reached has no steps      | 5     | 0    | 9    | none  |
