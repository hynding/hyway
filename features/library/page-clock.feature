@typescript
Feature: Page clock

    A game that is always in motion ticks at a steady pace, however fast its page is drawn. Its keys
    may do something only at times, and a guide may say what they do before it starts. The scenarios
    play a game that ticks every 10 ms while it is played.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="count"></b>
        <div id="overlay"><p id="overlay-text"></p><ul id="overlay-guide"></ul></div>
        </body></html>
        """
        And canvases record what they draw
        And the page of a game that keeps a steady pace of 10 ms

    Scenario: Nothing is drawn before the game starts
        Then no animation frame should be waiting
        And the board should have been drawn 1 time

    Scenario: The game ticks as often as the time between two frames asks for, and is drawn once
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        When the frame at 1025 ms is shown
        Then the page should show
            | element | shows |
            | count   | 2     |
        And the board should have been drawn 3 times
        When the frame at 1030 ms is shown
        Then the page should show
            | element | shows |
            | count   | 3     |

    Scenario: A frame that no tick is due for draws nothing
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        When the frame at 1008 ms is shown
        Then the board should have been drawn 2 times
        And an animation frame should be waiting

    Scenario: What a long stall missed is left out
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        When the frame at 9000 ms is shown
        Then the page should show
            | element | shows |
            | count   | 5     |

    Scenario: The time a game was paused for is not caught up with
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        And I press the key "Space"
        Then no animation frame should be waiting
        When I press the key "Space"
        And the frame at 1040 ms is shown
        And the frame at 1050 ms is shown
        Then the page should show
            | element | shows |
            | count   | 1     |

    Scenario: A key that does nothing at the time is left to the browser
        Then the page should leave the key "Enter" to the browser
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        And the frame at 1010 ms is shown
        And I press the key "Space"
        Then the page should keep the key "Enter" from the browser
        And the page should show
            | element | shows |
            | count   | 0     |

    Scenario: A direction may do something only at times
        Given I press the key "ArrowUp"
        And I press the key "Space"
        When I press the key "ArrowUp"
        Then the overlay should be shown

    Scenario: The guide shows under an overlay that has it
        Then the guide should be shown
        Given I press the key "ArrowUp"
        When I press the key "Space"
        Then the overlay should be shown
        And the guide should be hidden

    Scenario Outline: An address gives the numbers <what>
        When I read the numbers "maxSpeed, maxWaveSize" from the address "<address>"
        Then the numbers read should be "<numbers>"

        Examples:
            | what                             | address                               | numbers                    |
            | it is asked for                  | ?maxSpeed=24&maxWaveSize=2&level=9    | maxSpeed=24, maxWaveSize=2 |
            | that are whole and above 0       | ?maxSpeed=2.5&maxWaveSize=0           |                            |
            | that are numbers                 | ?maxSpeed=fast&maxWaveSize=1          | maxWaveSize=1              |
            | that are there                   | ?engine=rust                          |                            |
