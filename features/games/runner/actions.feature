@typescript @rust
Feature: Runner actions
    Up jumps, down slides, right shoots and left kicks. One attack runs at a time, also while
    jumping or sliding, so mixed obstacles are handled together. An action that cannot run yet waits
    a few ticks for its chance.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: running into a drone loses
        Given a "drone" at 900
        When the game ticks 40 times
        Then the status should be "lost"
        And the death cause should be "drone"

    Scenario: a shot defeats a drone
        Given a "drone" at 900
        When I press "shoot"
        And the game ticks 5 times
        Then the "drone" should be defeated
        And the events should be "defeat"
        When the game ticks 40 times
        Then the status should be "playing"

    Scenario: a shot from a slide passes under a drone
        Given a "drone" at 900
        When I press "slide,shoot"
        And the game ticks 40 times
        Then the status should be "lost"

    Scenario: a second shot waits for the first to finish
        Given the options
            | base spawn gap      | 100000 |
            | level distance      | 100000 |
            | action buffer ticks | 20     |
        And a new game
        And the game has started
        When I press "shoot,shoot"
        Then the number of shots should be 1
        When the game ticks 12 times
        Then the number of shots should be 1
        When the game ticks
        Then the number of shots should be 2

    Scenario: a brute catches the player from behind
        Given a "brute" at -200
        When the game ticks 90 times
        Then the status should be "lost"
        And the death cause should be "brute"

    Scenario: a kick defeats a brute within reach
        Given a "brute" at -200
        And the game has ticked 60 times
        When I press "kick"
        And the game ticks 30 times
        Then the "brute" should be defeated
        And the status should be "playing"

    Scenario: a kick before the brute is within reach misses
        Given a "brute" at -200
        When I press "kick"
        And the game ticks 90 times
        Then the status should be "lost"

    Scenario: jump and shoot clear a hurdle and a drone
        Given a "hurdle" at 700
        And a "drone" at 1100
        When I press "jump,shoot"
        And the game ticks 60 times
        Then the status should be "playing"
        And the "drone" should be defeated

    Scenario: slide and kick clear a beam and a brute
        Given a "beam" at 1700
        And a "brute" at -200
        And the game has ticked 62 times
        When I press "slide,kick"
        And the game ticks 40 times
        Then the status should be "playing"
        And the "brute" should be defeated
