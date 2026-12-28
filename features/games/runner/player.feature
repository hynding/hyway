@typescript @rust
Feature: Runner player
    The player runs in place while the world scrolls past. Up jumps: a jump clears a hurdle, and one
    pressed in the air waits a few ticks for the landing. Down slides under a beam, and in the air it
    drops the player faster.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: running into a hurdle loses
        Given a "hurdle" at 900
        When the game ticks 22 times
        Then the status should be "playing"
        When the game ticks
        Then the status should be "lost"
        And the death cause should be "hurdle"
        And the events should be "die"

    Scenario: jumping clears a hurdle
        Given a "hurdle" at 700
        When I press "jump"
        And the game ticks 40 times
        Then the status should be "playing"

    Scenario: a jump rises to its apex and lands
        When I press "jump"
        Then the player should be "jumping"
        When the game ticks 15 times
        Then the altitude should be 240
        And the player should be "falling"
        When the game ticks 16 times
        Then the altitude should be 0
        And the player should be "running"
        And the events should include "land"

    Scenario: a jump pressed just before landing runs on landing
        Given I have pressed "jump"
        And the game has ticked 26 times
        When I press "jump"
        And the game ticks 10 times
        Then the player should be "jumping"

    Scenario: a jump pressed too early in the air is dropped
        Given I have pressed "jump"
        And the game has ticked 5 times
        When I press "jump"
        And the game ticks 30 times
        Then the player should be "running"

    Scenario: running into a beam loses
        Given a "beam" at 900
        When the game ticks 40 times
        Then the status should be "lost"
        And the death cause should be "beam"

    Scenario: sliding passes under a beam
        Given a "beam" at 700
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
