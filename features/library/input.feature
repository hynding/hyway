@typescript
Feature: Input

    Rule: A page says when its player leaves it, so a game can pause

        Background:
            Given the following HTML
            """
            <!DOCTYPE html>
            <html><body><main id="game"></main></body></html>
            """
            And I listen for the player leaving the page

        Scenario: The browser tab is hidden
            When the browser tab is hidden
            Then the player should have left 1 time

        Scenario: The browser tab is shown again
            When the browser tab is shown
            Then the player should have left 0 times

        Scenario Outline: The page around the game sends it a message
            When a page from "<origin>" sends the message "<message>"
            Then the player should have left <times> times

            Examples:
                | origin               | message     | times |
                | https://game.example | hyway:leave | 1     |
                | https://game.example | hello       | 0     |
                | https://else.example | hyway:leave | 0     |

        Scenario: Listening stops
            When I stop listening for the player leaving the page
            And the browser tab is hidden
            And a page from "https://game.example" sends the message "hyway:leave"
            Then the player should have left 0 times
