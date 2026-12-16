@typescript
Feature: DOM Helpers

    Scenario: Using the Element Factory
        Given the following HTML
        """
        <!DOCTYPE html>
            <html>
                <head></head>
                <body></body>
            </html>
        """

    Rule: A required element is found by id and checked for its type

        Background:
            Given the following HTML
            """
            <!DOCTYPE html>
            <html><body><canvas id="board"></canvas><p id="score"></p></body></html>
            """

        Scenario: The element exists and has the type
            When I get the required "board" element as a "canvas"
            Then I should get the element with the id "board"

        Scenario Outline: The element is missing or has another type
            When I get the required "<id>" element as a "<type>"
            Then it should fail with the message: <message>

            Examples:
                | id     | type      | message                                         |
                | menu   | canvas    | No element has the id "menu"                    |
                | score  | canvas    | The element "score" is not a HTMLCanvasElement  |

    Rule: A canvas gives its 2D context or fails

        Background:
            Given the following HTML
            """
            <!DOCTYPE html>
            <html><body><canvas id="board"></canvas></body></html>
            """

        Scenario: The canvas can draw in 2D
            Given the "board" canvas can draw in 2D
            When I get the 2D context of the "board" canvas
            Then I should get that canvas's 2D context

        Scenario: The canvas cannot draw in 2D
            Given the "board" canvas cannot draw in 2D
            When I get the 2D context of the "board" canvas
            Then it should fail with the message: The canvas has no 2D context