@typescript @rust
Feature: Runner sliding
    Down slides. A slide passes under a beam; in the air it drops the player and slides on landing.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: running into a beam loses
        Given a beam at 900
        When the game ticks 40 times
        Then the status should be "lost"
        And the death cause should be "beam"

    Scenario: sliding passes under a beam
        Given a beam at 700
        When I press "slide"
        And the game ticks 40 times
        Then the status should be "playing"

    Scenario Outline: a slide lasts 36 ticks
        When I press "slide"
        And the game ticks <ticks> times
        Then the player should be "<movement>"

        Examples:
            | ticks | movement |
            | 35    | sliding  |
            | 36    | running  |

    Scenario: a slide in the air drops the player and slides on landing
        Given I have pressed "jump"
        And the game has ticked 5 times
        When I press "slide"
        And the game ticks 7 times
        Then the altitude should be 0
        And the player should be "sliding"

    Scenario: a jump ends a slide
        Given I have pressed "slide"
        And the game has ticked 3 times
        When I press "jump"
        Then the player should be "jumping"
