@typescript
Feature: DOM Helpers

    Rule: Element factories wrap new or existing elements in a chainable API

        Background:
            Given the following HTML
            """
            <!DOCTYPE html>
            <html><body><main id="app"><p class="note">Hi</p></main></body></html>
            """

        Scenario: A factory for a selector that matches nothing builds the element
            When I make an element factory for "section#intro.card.wide"
            And I set its "title" attribute to "Intro", toggle its "open" class and add a factory for "span"
            Then the factory's element should be '<section id="intro" class="card wide open" title="Intro"><span class=""></span></section>'

        Scenario: A factory for a selector that matches copies the element
            When I make an element factory for ".note"
            And I clear it
            Then the factory's element should be '<p class="note"></p>'
            And the page should still read 'Hi' in ".note"

        Scenario: A factory for an existing element changes the element in the page
            When I make an existing element factory for ".note"
            And I clear it
            Then the page should still read '' in ".note"

        Scenario: A factory listens for events on its element
            When I make an existing element factory for "#app"
            And it listens for "click" events
            And the "#app" element is clicked
            Then the factory should have heard 1 "click" event

        Scenario Outline: A factory needs something to wrap
            When I make <kind> factory for "<selector>"
            Then it should fail with the message: <message>

            Examples:
                | kind                | selector | message                                                      |
                | an element          |          | elementFactory requires a reference to an element            |
                | an existing element | #missing | elementFactory could not find element with selector #missing |

        Scenario: The abbreviations find and create elements
            Then qs, qsa and ce should find ".note", count 1 "p" and create a "div"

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