@typescript @rust
Feature: Path search

    Ways from a start to a goal through a graph of numbered nodes. An estimate says how much further
    each node may be from the goal, in the order of the nodes.

    Rule: every search finds a way by its own rule

        Background:
            Given the weighted edges
                | from | to | cost |
                | 0    | 1  | 1    |
                | 0    | 2  | 4    |
                | 1    | 3  | 1    |
                | 2    | 5  | 1    |
                | 3    | 4  | 1    |
                | 4    | 5  | 1    |
                | 5    | 0  | 9    |
                | 6    | 0  | 1    |
            And the estimates "3,3,1,2,1,0,9"

        Scenario Outline: <why>
            When I search for a path from 0 to 5 by "<search>"
            Then the found path should be "<path>" at a cost of <cost>
            And the search should have visited "<visited>"

            Examples:
                | search              | path      | cost | visited           | why                                                                      |
                | breadth first       | 0,2,5     | 5    | 0,1,2,3,5         | a breadth first search finds the fewest edges                            |
                | depth first         | 0,1,3,4,5 | 4    | 0,1,3,4,5         | a depth first search follows the first edge as far as it leads           |
                | uniform cost        | 0,1,3,4,5 | 4    | 0,1,3,4,2,5       | a uniform cost search finds the lowest cost                              |
                | greedy best first   | 0,2,5     | 5    | 0,2,5             | a greedy search takes the node that seems closest                        |
                | A*                  | 0,1,3,4,5 | 4    | 0,1,3,4,5         | an A* search finds the lowest cost and looks at fewer nodes              |
                | iterative deepening | 0,1,3,4,5 | 4    | 0,0,1,3,4,5       | iterative deepening finds the lowest cost in rounds                      |
                | beam of 1           | 0,2,5     | 5    | 0,2,5             | a narrow beam drops the way that seems longer                            |
                | beam of 2           | 0,2,5     | 5    | 0,2,1,5           | a wider beam looks at more nodes                                         |

        Scenario Outline: the search "<search>" ends without a path when the goal cannot be reached
            When I search for a path from 0 to 6 by "<search>"
            Then no path should be found

            Examples:
                | search              |
                | breadth first       |
                | depth first         |
                | uniform cost        |
                | greedy best first   |
                | A*                  |
                | iterative deepening |
                | beam of 2           |

        Scenario: a start that is a goal is a path by itself
            When I search for a path from 3 to 3 by "A*"
            Then the found path should be "3" at a cost of 0

        Scenario: iterative deepening gives up after the most visits it may make
            When I search for a path from 0 to 5 by "iterative deepening within 5"
            Then no path should be found
            And the search should have visited "0,0,1,3,4"

        Scenario: the lowest costs are those of every node that is reached
            Then the lowest costs from 0 should be "0,1,4,2,3,4,none"

        Scenario: a start outside the graph fails
            Then searching for a path from 9 to 5 by "breadth first" should fail with "node 9 is outside a graph of 7 nodes"

        Scenario: a beam that keeps nothing fails
            Then searching for a path from 0 to 5 by "beam of 0" should fail with "beam width must be a whole number of at least 1"

        Scenario: iterative deepening without a visit fails
            Then searching for a path from 0 to 5 by "iterative deepening within 0" should fail with "max visits must be a whole number of at least 1"

    Rule: an edge that costs less than nothing is refused

        Scenario Outline: the search "<search>" fails on it
            Given the weighted edges
                | from | to | cost |
                | 0    | 1  | -1   |
            And the estimates "0,0"
            Then searching for a path from 0 to 1 by "<search>" should fail with "the edge from node 0 to node 1 must cost at least 0"

            Examples:
                | search              |
                | uniform cost        |
                | beam of 1           |
                | iterative deepening |

    Rule: a grid path goes the cheapest way around what is closed

        A map has a row per line: a digit is what it costs to enter that point, and # is closed.

        Scenario: the path goes around a wall
            Given the map
                | 1#111 |
                | 1#1#1 |
                | 111#1 |
            Then the grid path from 0,0 to 4,2 should be "0,0 0,1 0,2 1,2 2,2 2,1 2,0 3,0 4,0 4,1 4,2"

        Scenario: the path avoids points that cost more than the way around them
            Given the map
                | 191 |
                | 111 |
            Then the grid path from 0,0 to 2,0 should be "0,0 0,1 1,1 2,1 2,0"

        Scenario: there may be no path
            Given the map
                | 1#1 |
            Then the grid path from 0,0 to 2,0 should be "none"

        Scenario: an end outside the grid fails
            Given the map
                | 111 |
            Then finding the grid path from 0,0 to 3,0 should fail with "point 3,0 is outside a grid of 3x1"

        Scenario: a point that costs less than 1 fails
            Given the map
                | 101 |
            Then finding the grid path from 0,0 to 2,0 should fail with "a step cost must be at least 1"
