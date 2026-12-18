@typescript @rust
Feature: Queue sort undo and restart
    Undo takes back pours one at a time, newest first. Restart goes back to the queues as dealt.

    Background:
        Given the queues
            | A | B | B | . |
            | C | B | . | . |
            | . | . | . | . |

    Scenario: undo takes back the last pour
        When I pour queue 1 into queue 2
        And I undo
        Then the events should be "undo"
        And the queues should be
            | A | B | B | . |
            | C | B | . | . |
            | . | . | . | . |
        And the moves should be 0

    Scenario: undo goes back one pour at a time
        When I pour queue 2 into queue 3
        And I pour queue 1 into queue 3
        And I undo
        Then the queues should be
            | A | B | B | . |
            | C | . | . | . |
            | B | . | . | . |
        And the moves should be 1

    Scenario: undo with no pours does nothing
        When I undo
        Then the events should be ""
        And the moves should be 0

    Scenario: undo clears the selection
        When I select queue 1
        And I undo
        Then no queue should be selected

    Scenario: undo after a stuck pour lets play go on
        Given the queues
            | A | B |
            | C | . |
            | B | . |
        When I pour queue 1 into queue 3
        Then the events should be "pour,fill,stuck"
        And the status should be "stuck"
        When I undo
        Then the status should be "playing"

    Scenario: restart goes back to the start
        When I pour queue 1 into queue 2
        And I select queue 2
        And I restart
        Then the queues should be
            | A | B | B | . |
            | C | B | . | . |
            | . | . | . | . |
        And the moves should be 0
        And no queue should be selected
        When I undo
        Then the events should be ""
