@typescript @rust
Feature: Ice slide solving
    The solver finds the fewest slides that collect every gem left, from where the piece is now.
    The par of a level is the length of that solution from the start. Ties go to the direction
    that comes first in the order up, down, left, right.

    Scenario: the par is the fewest slides that collect every gem
        Given the board
            | @ | . | . | # |
            | . | . | . | . |
            | . | . | . | * |
            | * | . | . | . |
        Then the par should be 3
        And the solution should be "down,right,up"

    Scenario: a gem the piece can never stop beside or slide over makes the level unsolvable
        Given the board
            | @ | . | . | . |
            | . | # | # | . |
            | . | # | * | . |
            | . | . | . | . |
        Then the level should have no solution
        And the hint should be "none"

    Scenario: the solution starts from where the piece is now
        Given the board
            | @ | . | * | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | * | . |
        When I slide "down"
        Then the solution should be "right,up,left"
        And the hint should be "right"

    Scenario: a won level needs no more slides
        Given the board
            | @ | * | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        Then the solution should be ""

    Scenario: following the solution wins in par
        Given the board
            | . | . | . | . | # |
            | . | # | * | . | . |
            | * | . | . | . | * |
            | . | . | # | . | . |
            | @ | . | . | * | . |
        When I follow the solution
        Then the status should be "won"
        And the moves should equal the par
