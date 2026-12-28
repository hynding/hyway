@typescript
Feature: Boards

    A board shows a scene: a size in cells and the pictures on them, back to front. The same scene
    can be shown with elements or drawn on a canvas.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body><div id="board">Loading</div><canvas id="drawn"></canvas></body></html>
        """
        And canvases record what they draw
        And pictures load at once

    Rule: An element board places an image per picture

        Background:
            Given an element board in "board"

        Scenario: Each picture is an image as large as a cell, turned when it says so
            When I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 1,0 | 90   |
            Then the board should show
                | picture  | left | top | width | height | transform     |
                | food.svg | 75%  | 50% | 25%   | 50%    |               |
                | head.svg | 25%  | 0%  | 25%   | 50%    | rotate(90deg) |
            And the board should be shaped "4 / 2"

        Scenario: An image stays for the picture in its place, which may move, turn or change
            Given I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 1,0 | 90   |
            When I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | body.svg | 2,0 |      |
            Then the board should show
                | picture  | left | top | width | height | transform |
                | food.svg | 75%  | 50% | 25%   | 50%    |           |
                | body.svg | 50%  | 0%  | 25%   | 50%    |           |
            And the board should have made 2 images

        Scenario: Only what changed is touched
            Given I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 1,0 | 90   |
            When I count the changes while I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 2,0 | 90   |
            Then only the picture "head.svg" should have changed

        Scenario: A smaller scene drops the images it has no picture for
            Given I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 1,0 | 90   |
            When I draw a 2 by 2 scene
                | picture  | at  | turn |
                | food.svg | 1,1 |      |
            Then the board should show
                | picture  | left | top | width | height | transform |
                | food.svg | 50%  | 50% | 50%   | 50%    |           |

    Rule: A canvas board draws the pictures that have loaded

        Background:
            Given a canvas board in "drawn"

        Scenario: Each picture is drawn on its cell, turned about its middle when it says so
            When I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
                | head.svg | 1,0 | 180  |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 128, 64)
                drawImage(food.svg, 96, 32, 32, 32)
                save()
                translate(48, 16)
                rotate(3.141592653589793)
                drawImage(head.svg, -16, -16, 32, 32)
                restore()
                """
            And the "#drawn" canvas should be 128 by 64

        Scenario: Cells are as sharp as the canvas is shown
            Given the "drawn" canvas is 200 pixels wide on the page
            When I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
            Then the "#drawn" canvas should be 200 by 100

        Scenario: A picture that arrives late is drawn then
            Given the picture "food.svg" is still loading
            When I draw a 1 by 1 scene
                | picture  | at  | turn |
                | food.svg | 0,0 |      |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 32, 32)
                """
            When the picture "food.svg" arrives
            Then the canvas should have drawn
                """
                clearRect(0, 0, 32, 32)
                clearRect(0, 0, 32, 32)
                drawImage(food.svg, 0, 0, 32, 32)
                """
