@typescript
Feature: Game pages

    A game page shows a game on a board with its numbers and an overlay, and hands the player's
    clicks, keys and swipes to it. The scenarios play a game that counts its ticks.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="count"></b><button id="pause"><img id="pause-icon"></button>
        <div id="overlay"><img id="overlay-icon"><p id="overlay-text"></p></div>
        </body></html>
        """
        And the page of a game that ticks every 100 ms while it is played

    Scenario: The page shows the game before anything happens
        Then the page should show
            | element      | shows                 |
            | count        | 0                     |
            | pause-icon   | icon-pause.svg        |
            | overlay-icon | icon-play.svg         |
            | overlay-text | Press an arrow key    |
        And the board should have been drawn 1 time
        And no tick should be due

    Scenario: A direction starts the game, whose overlay goes away
        When I press the key "ArrowUp"
        Then the overlay should be hidden
        And a tick should be due in 100 ms

    Scenario: Each tick is shown and brings the next
        Given I press the key "ArrowUp"
        When the tick comes
        Then the page should show
            | element | shows |
            | count   | 1     |
        And a tick should be due in 100 ms

    Scenario: An action leaves the tick that is due alone
        Given I press the key "ArrowUp"
        When I press the key "ArrowLeft"
        Then 1 tick should have been scheduled

    Scenario Outline: The clock stands still once the game is paused by <what>
        Given I press the key "ArrowUp"
        When <action>
        Then the page should show
            | element      | shows         |
            | pause-icon   | icon-play.svg |
            | overlay-text | Paused        |
        And no tick should be due

        Examples:
            | what              | action                      |
            | a key             | I press the key "Space"     |
            | a button          | I click the button "pause"  |
            | leaving the page  | the browser tab is hidden   |

    Scenario: A key held down acts once
        Given I press the key "ArrowUp"
        When I hold the key "Space" down
        Then the overlay should be shown

    Scenario: A picture that stays is not loaded again
        Given I count the pictures loaded
        When I press the key "ArrowUp"
        Then 0 pictures should have been loaded
