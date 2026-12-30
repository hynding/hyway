@typescript
Feature: Page moments

    A game may work out an action at once while its page plays the outcome back, one moment after
    another. A moment lasts as long as the pictures of its scene move.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="moment"></b><b id="looks"></b><button id="look"></button><button id="stop"></button>
        </body></html>
        """
        And the page of a game that plays its moments

    Scenario: Each moment comes once the pictures of the one before have moved
        Then no tick should be due
        When I swipe the board's picture "left"
        Then the page should show
            | element | shows     |
            | moment  | left swap |
        And no tick should be due
        When the scene's first frame is shown
        Then a tick should be due in 180 ms
        When the tick comes
        And the scene's first frame is shown
        Then the page should show
            | element | shows     |
            | moment  | left drop |
        When the tick comes
        Then the page should show
            | element | shows |
            | moment  | still |
        And 0 frames should be waited for
        And no tick should be due

    Scenario: What the player does meanwhile does not hold a moment up
        Given I swipe the board's picture "up"
        And the scene's first frame is shown
        When I click the button "look"
        Then the page should show
            | element | shows   |
            | moment  | up swap |
            | looks   | 1       |
        And 1 tick should have been scheduled
        And 0 frames should be waited for

    Scenario: An action that ends what plays calls the next moment off
        Given I swipe the board's picture "up"
        And the scene's first frame is shown
        When I click the button "stop"
        Then no tick should be due

    Scenario: Another moment takes the place of the one that plays
        Given I swipe the board's picture "up"
        And the scene's first frame is shown
        When I press the key "ArrowDown"
        And the scene's first frame is shown
        Then the page should show
            | element | shows       |
            | moment  | down by key |
        And a tick should be due in 180 ms

    Scenario: A swipe over the page is the pictures' alone where they hear it
        When I swipe 60 pixels down
        Then the page should show
            | element | shows |
            | moment  | still |
