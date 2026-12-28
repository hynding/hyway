@typescript @rust
Feature: Grids

    Scenario Outline: an open path goes on in one direction until a point is not open
        When I follow the open path from <from> "<direction>" on a 4x4 grid with "<closed>" closed
        Then the open path should be "<path>"

        Examples:
            | from | direction | closed  | path        |
            | 0,1  | right     |         | 1,1 2,1 3,1 |
            | 0,1  | right     | 3,1     | 1,1 2,1     |
            | 2,3  | up        | 2,0 1,1 | 2,2 2,1     |
            | 2,1  | down      | 2,1     | 2,2 2,3     |
            | 2,1  | left      | 1,1     |             |
            | 0,0  | up        |         |             |

    Scenario: the matching points are the places of the items that match
        When I find the points of "*" in the rows
            | . | * | . |
            | * | . | . |
            | . | * | * |
        Then the matching points should be "1,0 0,1 1,2 2,2"

    Scenario: rows without the item have no matching points
        When I find the points of "*" in the rows
            | . | . |
        Then the matching points should be ""

    Scenario: the grid item is the one in the point's row and column
        When I get the grid item at 2,1 in the rows
            | a | b | c |
            | d | e | f |
        Then the grid item should be "f"

    Rule: The visiting directions are the fewest open paths that pass every target

        Scenario Outline: the visiting directions from <start> to <targets>
            When I find the visiting directions from <start> to "<targets>" on a 4x4 grid with "<closed>" closed
            Then the visiting directions should be "<directions>"

            Examples:
                | start | targets | closed          | directions    |
                | 0,0   | 3,2 0,3 | 3,0             | down,right,up |
                | 0,0   | 3,3     |                 | down,right    |
                | 0,0   | 2,2     | 1,1 2,1 1,2     | none          |
                | 0,0   | 1,0     | 1,0 0,1         | none          |
                | 0,0   | 0,0     |                 |               |
                | 0,0   | 0,0 3,0 |                 | right         |
                | 0,0   |         |                 |               |

        Scenario: more targets than the search can keep apart fail
            Then finding the visiting directions to 21 targets should fail with "targets must be at most 20"

    Rule: A random walk takes one of the open paths at each step

        Scenario Outline: a walk of <count> steps with the random numbers <randoms>
            Given the random numbers "<randoms>"
            When I take a random walk of <count> steps from <start> on a 4x4 grid with "<closed>" closed
            Then the walk should pass "<passed>"

            Examples:
                | randoms | count | start | closed  | passed                  |
                | 0.9,0   | 2     | 0,0   |         | 1,0 2,0 3,0 3,1 3,2 3,3 |
                | 0.9     | 2     | 0,0   |         | 1,0 2,0 3,0             |
                | 0       | 3     | 2,0   | 2,2     | 2,1                     |
                | 0       | 5     | 0,0   | 1,0 0,1 |                         |
                | 0       | 0     | 0,0   |         |                         |
