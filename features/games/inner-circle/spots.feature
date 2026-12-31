@typescript @rust
Feature: Inner circle spots
    One spot lies in the arena at a time. It is worth less the longer it waits, and collecting it
    brings the next one and, every few spots, another ball.

    Background:
        Given the options
            | starting balls | 0 |
            | spots per ball | 2 |
            | max balls      | 1 |
        And a new game

    Scenario: a player that touches the spot collects it
        Given the spot is at "540,500"
        When I steer "1,0"
        And the game ticks
        Then the spots collected should be 1
        And the score should be 10
        And the events should be "collect"
        And everything should be in the arena

    Scenario: a player beside the spot does not
        Given the spot is at "560,500"
        When I steer "1,0"
        And the game ticks
        Then the spots collected should be 0
        And there should be no events

    Scenario Outline: a spot is worth less the longer it waits, and never nothing
        Given the spot is at "540,500"
        And the spot has waited <waited> ticks
        When I steer "1,0"
        And the game ticks
        Then the score should be <worth>

        Examples:
            | waited | worth |
            | 28     | 10    |
            | 29     | 9     |
            | 5000   | 1     |

    Scenario: a ball comes in every few spots, until there are as many as may be
        Given the spot is at "540,500"
        When I steer "1,0"
        And the game ticks
        Then the number of balls should be 0
        Given the spot is at "540,500"
        When the game ticks
        Then the number of balls should be 1
        And the events should be "collect,arrive"
        Given the spot is at "540,500"
        When the game ticks
        Given the spot is at "540,500"
        When the game ticks
        Then the spots collected should be 4
        And the number of balls should be 1
