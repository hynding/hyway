@typescript
Feature: Page ticks

    A page that shows what its game's ticks report is asked for all the ticks before a frame at once,
    so that what one of them reports is not lost to the next.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="count"></b>
        <div id="overlay"><p id="overlay-text"></p><ul id="overlay-guide"></ul></div>
        </body></html>
        """
        And canvases record what they draw
        And the page of a game that takes its ticks of 10 ms together

    Scenario: The ticks before a frame are done together, and the frame is drawn once
        Given I press the key "ArrowUp"
        And the frame at 1000 ms is shown
        When the frame at 1035 ms is shown
        Then the page should show
            | element | shows |
            | count   | 3     |
        And the page should have heard "draw, draw, 3 ticks, draw"
