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
