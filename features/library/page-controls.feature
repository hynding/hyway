@typescript
Feature: Page controls

    Beside buttons and keys, a game page may be played by pressing its board, say how the game
    stands, play steps by itself and start games with other settings. The scenarios play a game
    that counts up to a goal.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="count"></b><button id="play"></button><button id="look"></button>
        <div id="stage"><div id="overlay">
        <p id="overlay-text"></p><small id="overlay-detail"></small><button id="overlay-button"></button>
        </div></div>
        <i id="answer"></i>
        <form id="settings"><input name="goal" type="number" value="3"><p id="settings-problem"></p></form>
        </body></html>
        """
        And the page of a game that counts to 5

    Scenario: The page says how the game stands until there is an answer to show
        Then the page should show
            | element | shows   |
            | answer  | 5 to go |
        When I click the button "look"
        Then the page should show
            | element | shows          |
            | answer  | It says 0 of 5 |
        When I press the board's picture
        Then the page should show
            | element | shows   |
            | count   | 1       |
            | answer  | 4 to go |

    Scenario: What an answer changes is shown with it
        When I click the button "look"
        Then the page should show
            | element | shows          |
            | count   | 0 (looked)     |
            | answer  | It says 0 of 5 |

    Scenario: A play does its steps one by one
        When I click the button "play"
        Then the page should show
            | element | shows    |
            | count   | 0        |
            | answer  | Watch me |
        And a tick should be due in 50 ms
        When the tick comes
        Then the page should show
            | element | shows   |
            | count   | 1       |
            | answer  | 4 to go |
        When the tick comes
        And the tick comes
        And the tick comes
        And the tick comes
        Then no tick should be due
        And the overlay should be shown

    Scenario Outline: A play ends when <what>
        Given I click the button "play"
        And the tick comes
        When <action>
        Then no tick should be due

        Examples:
            | what                    | action                       |
            | the board is pressed    | I press the board's picture  |
            | a question is asked     | I click the button "look"    |
            | the player looks away   | the browser tab is hidden    |
            | settings are applied    | I send the settings          |

    Scenario: The settings start another game
        Given I press the board's picture
        When I send the settings
        Then the page should show
            | element | shows   |
            | count   | 0       |
            | answer  | 3 to go |

    Scenario: The stage has the status for the page's styles, and an overlay may need no picture
        Then the stage should have the status "playing"
        When I click the button "play"
        And the tick comes
        And the tick comes
        And the tick comes
        And the tick comes
        And the tick comes
        Then the stage should have the status "won"
        And the page should show
            | element        | shows          |
            | overlay-text   | You did it     |
            | overlay-detail | It took 5      |
