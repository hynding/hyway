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

    Rule: The arrow keys and WASD point somewhere together for as long as they are held

        Background:
            Given the following HTML
            """
            <!DOCTYPE html>
            <html><body><main id="game"></main><form><input id="name"></form></body></html>
            """
            And I listen for the arrows held

        Scenario Outline: <what>
            When the keys "<keys>" go down and up
            Then the arrows should have pointed "<pointed>"

            Examples:
                | what                                        | keys                                        | pointed         |
                | One key points its way until it is let go   | +ArrowRight -ArrowRight                     | 1,0 0,0         |
                | Two keys point between their ways           | +ArrowRight +KeyW -ArrowRight               | 1,0 1,-1 0,-1   |
                | Opposite keys point nowhere                 | +ArrowLeft +KeyD -ArrowLeft                 | -1,0 0,0 1,0    |
                | A key that repeats is told once             | +ArrowDown +ArrowDown                       | 0,1             |
                | A second key of the same way changes nothing | +ArrowUp +KeyW -ArrowUp                    | 0,-1            |
                | Another key points nowhere                  | +KeyQ -KeyQ                                 |                 |
                | A key with a modifier is the browser's      | +Control+ArrowLeft                          |                 |

        Scenario: Leaving the window lets go of every key
            When the keys "+ArrowRight +ArrowDown" go down and up
            And the window is left
            Then the arrows should have pointed "1,0 1,1 0,0"

        Scenario: Listening stops
            When I stop listening for the arrows held
            And the keys "+ArrowRight -ArrowRight" go down and up
            And the window is left
            Then the arrows should have pointed ""

        Scenario: A key typed in a field is not the game's
            When the key "KeyA" goes down in the field "name"
            Then the arrows should have pointed ""
