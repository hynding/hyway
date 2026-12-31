@typescript
Feature: Game pages

    A game page shows a game on a board with its numbers and an overlay, and hands the player's
    clicks, keys and swipes to it. The scenarios play a game that counts its ticks.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="count"></b><button id="pause"><img id="pause-icon"></button>
        <button id="hint"></button><i id="answer"></i>
        <div id="overlay">
        <img id="overlay-icon"><p id="overlay-text"></p><button id="overlay-button"></button>
        </div>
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

    Scenario Outline: A swipe <what>
        When I swipe <swipe>
        Then the overlay should be <overlay>

        Examples:
            | what                                 | swipe                               | overlay |
            | is a direction                       | 40 pixels down                      | hidden  |
            | that goes nowhere is none            | 10 pixels down                      | shown   |
            | that scrolls the page is not a swipe | 40 pixels down and the page scrolls | shown   |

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

    Scenario: The overlay has a button only where there is something to do from it
        Then the overlay's button should be hidden
        Given I press the key "ArrowUp"
        When I press the key "Space"
        Then the overlay's button should be shown
        And the page should show
            | element        | shows     |
            | overlay-button | Play on   |
        When I click the button "overlay-button"
        Then the overlay should be hidden

    Scenario: An answer stays until the game changes
        When I click the button "hint"
        Then the page should show
            | element | shows            |
            | answer  | Look at 0        |
        When I press the key "KeyN"
        Then the page should show
            | element | shows            |
            | answer  | Look at 0        |
        When I press the key "ArrowUp"
        Then the page should show
            | element | shows |
            | answer  |       |

    Scenario: A game may be steered by the arrows held and by pointing at the board
        Given the page of a game that shows where it is steered
        When the keys "+ArrowRight +ArrowUp" go down and up
        Then the page should show
            | element | shows      |
            | count   | steer 1,-1 |
        When the player points at "3,4" on the page's board
        Then the page should show
            | element | shows     |
            | count   | go to 3,4 |

    Scenario: A picture that stays is not loaded again
        Given I count the pictures loaded
        When I press the key "ArrowUp"
        Then 0 pictures should have been loaded
