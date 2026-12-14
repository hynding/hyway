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
