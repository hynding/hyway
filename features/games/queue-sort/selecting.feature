@typescript @rust
Feature: Queue sort selecting
    Selecting is how a player pours: select the queue to pour from, then the queue to pour into.

    Background:
        Given the queues
            | A | B | B | . |
            | C | B | . | . |
            | A | A | A | A |
            | . | . | . | . |

    Scenario: selecting a queue picks up its top run
        When I select queue 1
        Then the events should be "select"
        And queue 1 should be selected
        And the selected run should be 2 items

    Scenario: selecting the selected queue again puts the run back
        When I select queue 1
        And I select queue 1
        Then the events should be "deselect"
        And no queue should be selected

    Scenario Outline: a queue with nothing to pour can't be selected
        When I select queue <queue>
        Then the events should be ""
        And no queue should be selected

        Examples:
            | queue | why                 |
            | 3     | it is complete      |
            | 4     | it is empty         |
            | 9     | there is no queue 9 |

    Scenario: selecting a second queue pours into it
        When I select queue 1
        And I select queue 4
        Then the events should be "pour"
        And the queues should be
            | A | . | . | . |
            | C | B | . | . |
            | A | A | A | A |
            | B | B | . | . |
        And no queue should be selected

    Scenario: a rejected pour clears the selection
        When I select queue 2
        And I select queue 3
        Then the events should be "reject"
        And no queue should be selected
