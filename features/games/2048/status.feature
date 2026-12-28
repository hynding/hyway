@typescript @rust
Feature: 2048 status
    The game is won when a tile reaches the target, and lost when no slide can change the board.

    Scenario: a full board with no equal neighbours is lost
        Given the board
            | 2 | 4 | 2 | 4 |
            | 4 | 2 | 4 | 2 |
            | 2 | 4 | 2 | 4 |
            | 4 | 2 | 4 | 2 |
        Then no move should be possible
        And the status should be "lost"

    Scenario: a full board with two equal neighbours is still played
        Given the board
            | 2 | 4 | 2 | 4 |
            | 4 | 2 | 4 | 2 |
            | 2 | 4 | 2 | 8 |
            | 4 | 2 | 4 | 8 |
        Then the status should be "playing"

    Scenario: merging into the target wins
        Given the board
            | 1024 | 1024 | . | . |
            | .    | .    | . | . |
            | .    | .    | . | . |
            | .    | .    | . | . |
        When I move "left" with seed 1
        Then the status should be "won"

    Scenario: a won game ignores moves until the player continues
        Given the board
            | . | 2048 | . | . |
            | . | .    | . | . |
            | . | .    | . | . |
            | . | .    | . | . |
        When I move "left" with seed 1
        Then nothing should have moved
        And the status should be "won"

    Scenario: continuing a won game resumes play
        Given the board
            | 2048 | . | . | . |
            | .    | . | . | . |
            | .    | . | . | . |
            | .    | . | . | . |
        When I continue the game
        Then the status should be "playing"
        When I move "right" with seed 1
        Then the board should have changed
        And the status should be "playing"

    Scenario: continuing a game that is not won changes nothing
        Given the board
            | 2 | 4 | 2 | 4 |
            | 4 | 2 | 4 | 2 |
            | 2 | 4 | 2 | 4 |
            | 4 | 2 | 4 | 2 |
        When I continue the game
        Then the status should be "lost"
