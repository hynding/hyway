@Rust @RustOnly
Feature: Rust core utilities

    Scenario Outline: direction opposites
        Then the opposite of "<direction>" should be "<opposite>"

        Examples:
            | direction | opposite |
            | up        | down     |
            | down      | up       |
            | left      | right    |
            | right     | left     |

    Scenario Outline: direction deltas
        Then the delta of "<direction>" should be <dx>,<dy>

        Examples:
            | direction | dx | dy |
            | up        | 0  | -1 |
            | down      | 0  | 1  |
            | left      | -1 | 0  |
            | right     | 1  | 0  |

    Scenario: random booleans compare against the probability
        When I roll a random boolean with probability 0.5 and a fixed random of 0.4
        Then the random boolean should be true
        When I roll a random boolean with probability 0.5 and a fixed random of 0.5
        Then the random boolean should be false

    Scenario: random booleans reject invalid probabilities
        Then a random boolean with probability 1.5 should panic

    Scenario: random integers accept bounds in either order
        When I draw a random integer between 3 and 0 with a fixed random of 0.0
        Then the random integer should be 0
        When I draw a random integer between 0 and 3 with a fixed random of 0.999999
        Then the random integer should be 3

    Scenario: random item picks from the slice
        When I pick a random item from "a,b,c" with a fixed random of 0.5
        Then the random item should be "b"

    Scenario: random item of an empty slice is none
        When I pick a random item from "" with a fixed random of 0.5
        Then the random item should be "none"

    Scenario: unoccupied indices are listed in ascending order
        When I list the unoccupied indices of 4 slots with "1,3" occupied
        Then the unoccupied indices should be "0,2"

    Scenario: stepping a point moves it one cell
        When I step the point 0,0 "left"
        Then the stepped point should be -1,0

    Scenario: points outside the grid are detected
        Then the point 0,0 in a 4x4 grid should be inside
        And the point -1,0 in a 4x4 grid should be outside
        And the point 4,0 in a 4x4 grid should be outside
