@typescript @rust
Feature: Grid boxes

    Boxes are written "width by height", and several of them apart with commas. A run in a row or
    column is a box one cell wide.

    Scenario: the grid points go row by row
        Then the points of a 3 by 2 grid should be "0,0 1,0 2,0 0,1 1,1 2,1"

    Scenario Outline: <case>
        When I find the points in the equal boxes of "<boxes>" in the rows
            | a | b | a | a |
            | a | b | b | c |
            | a | b | b | c |
        Then the points in the boxes should be "<points>"
        And there should be such a box: <has box>

        Examples:
            | case                                   | boxes          | points                      | has box |
            | a run in a column                      | 1 by 3         | 0,0 1,0 0,1 1,1 0,2 1,2     | yes     |
            | a run in a row that is too short       | 3 by 1         |                             | no      |
            | a box of two by two                    | 2 by 2         | 1,1 2,1 1,2 2,2             | yes     |
            | points in more than one box, each once | 2 by 2, 1 by 2 | 0,0 1,0 0,1 1,1 2,1 3,1 0,2 1,2 2,2 3,2 | yes |
            | a box too big for the rows             | 5 by 1, 1 by 4 |                             | no      |
            | no boxes to look for                   |                |                             | no      |

    Scenario: rows with nothing in them have no boxes
        When I find the points in the equal boxes of "1 by 1" in no rows
        Then the points in the boxes should be ""
        And there should be such a box: no

    Scenario Outline: a box of <box> has no cells
        Then finding the equal boxes of "<box>" should fail with "a box must be at least 1 by 1"

        Examples:
            | box    |
            | 0 by 2 |
            | 2 by 0 |

    Scenario: swapped items take each other's place
        When I swap the grid items at 0,0 and 1,1 in the rows
            | a | b |
            | c | d |
        Then the rows should be
            | d | b |
            | c | a |

    Scenario Outline: swapping neighbours for a box: <case>
        When I look for a swap that leaves an equal box of "<boxes>" in the rows
            | a | b | a | a |
            | b | c | d | e |
            | b | d | c | f |
        Then there should be such a swap: <has swap>

        Examples:
            | case                                 | boxes          | has swap |
            | a swap across a row makes a run      | 3 by 1         | yes      |
            | a swap across a row makes a column   | 1 by 3         | yes      |
            | no swap makes the box                | 2 by 2         | no       |
            | a box that is there already stays    | 1 by 2         | yes      |
            | one of the boxes is enough           | 2 by 3, 3 by 1 | yes      |
            | a run longer than any swap can make  | 4 by 1         | no       |
            | a box too big for the rows           | 5 by 1         | no       |
            | no boxes to look for                 |                | no       |

    Scenario: a swap down a column can make a run in a row
        When I look for a swap that leaves an equal box of "3 by 1" in the rows
            | b | c | a |
            | a | a | d |
        Then there should be such a swap: yes

    Scenario: a single item has no neighbour to swap with
        When I look for a swap that leaves an equal box of "1 by 1" in the rows
            | a |
        Then there should be such a swap: no

    Scenario: replaced items leave the others as they are
        When I replace the grid items at "0,0 1,0 1,2" by "x,y,z" in the rows
            | a | b |
            | c | d |
            | e | f |
        Then the rows should be
            | x | y |
            | c | d |
            | e | z |

    Scenario: there must be an item for each point
        Then replacing 2 grid items by 1 should fail with "there must be as many items as points"

    Scenario Outline: the ring distance from <point> is the steps to the nearest center
        Then the ring distance from <point> to "<centers>" should be <distance>

        Examples:
            | point | centers | distance |
            | 2,2   | 0,1 5,5 | 2        |
            | 2,2   | 3,3     | 1        |
            | 2,2   | 0,0 2,2 | 0        |

    Scenario: a ring distance needs a center
        Then the ring distance to no centers should fail with "there must be at least one center"

    Scenario Outline: a varied grid of <kinds> kinds without boxes of <boxes>
        Given a seeded random with seed <seed>
        When I make a random varied grid of <size> with <kinds> kinds and no "<boxes>"
        Then the grid should be <size> of numbers below <kinds>
        And no box of "<boxes>" should hold one number

        Examples:
            | size   | kinds | boxes                          | seed |
            | 8 by 6 | 3     | 3 by 1, 1 by 3                 | 1    |
            | 5 by 9 | 3     | 3 by 1, 1 by 3, 2 by 2         | 2    |
            | 6 by 6 | 4     | 4 by 1, 1 by 4, 3 by 2, 2 by 3 | 3    |

    Scenario: the numbers are picked from those that fill no box
        Given the random numbers "0"
        When I make a random varied grid of 4 by 3 with 3 kinds and no "2 by 1, 1 by 2"
        Then the rows should be
            | 0 | 1 | 0 | 1 |
            | 1 | 0 | 1 | 0 |
            | 0 | 1 | 0 | 1 |

    Scenario: some cell may have no number to take
        Then a random varied grid of 1 kind and no "2 by 1" should fail with "every kind would fill a box"
