@typescript @rust
Feature: Inner circle status
    The game waits until the player moves, pauses on request and ends when a ball touches the player.

    Scenario: a new game waits for the player with a spot and the first balls
        Given a new game
        When the game ticks 10 times
        Then the status should be "ready"
        And the player should be about at 500,500
        And the number of balls should be 2
        And there should be no events
        And everything should be in the arena

    Scenario: a paused game does not advance
        Given the options
            | starting balls | 0 |
        And a new game
        When I steer "1,0"
        And I toggle pause
        And the game ticks 10 times
        Then the status should be "paused"
        And the player should be about at 500,500

    Scenario: pausing a paused game resumes it
        Given a new game
        When I steer "1,0"
        And I toggle pause
        And I toggle pause
        Then the status should be "playing"

    Scenario: a game that has not started cannot be paused
        Given a new game
        When I toggle pause
        Then the status should be "ready"

    Scenario: a ball that touches the player ends the game
        Given the options
            | starting balls | 0 |
        And a new game
        And the spot is at "500,100"
        And a ball at "562,500" moving "-5,0"
        When I head to "500,500"
        And the game ticks
        Then the status should be "lost"
        And the events should be "lose"

    Scenario: a lost game stands still
        Given the options
            | starting balls | 0 |
        And a new game
        And a ball at "562,500" moving "-5,0"
        When I head to "500,500"
        And the game ticks
        And I steer "1,0"
        And I head to "100,500"
        And the game ticks 10 times
        Then the status should be "lost"
        And the player should be about at 500,500
        And there should be no events

    Scenario Outline: a new game refuses options that cannot be played
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option          | value | message                                       |
            | player speed    | 0     | player speed must be more than 0              |
            | ball speed      | 0     | ball speed must be more than 0                |
            | ball speed step | -0.5  | ball speed step must be at least 0            |
            | max balls       | 1     | max balls must be at least the starting balls |
            | spots per ball  | 0     | spots per ball must be at least 1             |
