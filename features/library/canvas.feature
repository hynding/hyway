@typescript
Feature: Canvas

    Canvas draws lists of assets on a canvas element, and Canvas2dRenderer draws circles and
    polygons once or on every animation frame. Both draw through the canvas's 2D context.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body><canvas id="board"></canvas><main></main></body></html>
        """
        And canvases record what they draw

    Rule: A Canvas finds or creates its canvas element

        Scenario: The canvas the selector matches is sized
            When I create a canvas with the options
                | selector       | #board |
                | parentSelector | body   |
                | width          | 300    |
                | height         | 200    |
                | context        | 2d     |
            Then the "#board" canvas should be 300 by 200

        Scenario: Without a selector, a new canvas goes in the parent
            When I create a canvas with the options
                | selector       |      |
                | parentSelector | main |
                | width          | 300  |
                | height         | 200  |
                | context        | 2d   |
            Then the "main > canvas" canvas should be 300 by 200

        Scenario: With no options, the canvas element in the page is 800 by 600
            When I create a canvas with no options
            Then the "#board" canvas should be 800 by 600

        Scenario Outline: The canvas cannot be found or drawn on
            When I create a canvas with the options
                | selector       | <selector> |
                | parentSelector | <parent>   |
                | width          | 300        |
                | height         | 200        |
                | context        | <context>  |
            Then it should fail with the message: <message>

            Examples:
                | selector | parent   | context | message                                    |
                | #nothing | body     | 2d      | No element matches the selector "#nothing" |
                | main     | body     | 2d      | The element "main" is not a canvas         |
                |          |          | 2d      | Canvas could not be created                |
                |          | #nothing | 2d      | No element matches the selector "#nothing" |
                | #board   | body     | webgl   | Canvas context could not be created        |

    Rule: A Canvas erases itself, then draws each asset

        Background:
            Given a 100 by 50 canvas on "#board"

        Scenario: Each kind of asset is drawn
            When I render the assets
            """
            [
              { "type": "circle", "x": 5, "y": 6, "radius": 2, "color": "red" },
              { "type": "rectangle", "x": 1, "y": 2, "width": 3, "height": 4, "color": "blue" },
              { "type": "line", "x1": 0, "y1": 0, "x2": 9, "y2": 9, "color": "green", "width": 2 },
              { "type": "text", "x": 7, "y": 8, "text": "Hi", "size": 12, "font": "serif", "color": "black" },
              { "type": "image", "x": 1, "y": 1, "width": 10, "height": 10, "src": "tile.png" }
            ]
            """
            Then the canvas should have drawn
            """
            clearRect(0, 0, 100, 50)
            beginPath()
            arc(5, 6, 2, 0, 6.283185307179586)
            fillStyle = red
            fill()
            closePath()
            fillStyle = blue
            fillRect(1, 2, 3, 4)
            beginPath()
            moveTo(0, 0)
            lineTo(9, 9)
            strokeStyle = green
            lineWidth = 2
            stroke()
            closePath()
            font = 12px serif
            fillStyle = black
            fillText(Hi, 7, 8)
            drawImage(image tile.png, 1, 1, 10, 10)
            """

        Scenario: A polygon is filled and outlined
            When I render the assets
            """
            [
              {
                "type": "polygon",
                "points": [{ "x": 0, "y": 0 }, { "x": 4, "y": 0 }, { "x": 4, "y": 3 }],
                "color": "yellow", "strokeColor": "black", "strokeWidth": 1
              }
            ]
            """
            Then the canvas should have drawn
            """
            clearRect(0, 0, 100, 50)
            beginPath()
            moveTo(0, 0)
            lineTo(0, 0)
            lineTo(4, 0)
            lineTo(4, 3)
            closePath()
            fillStyle = yellow
            fill()
            strokeStyle = black
            lineWidth = 1
            stroke()
            """

        Scenario: A polygon with no points fails
            When I render the assets
            """
            [{ "type": "polygon", "points": [], "color": "yellow", "strokeColor": "black", "strokeWidth": 1 }]
            """
            Then it should fail with RangeError: index 0 is outside an array of 0 items

    Rule: A Canvas2dRenderer draws its graphics on animation frames

        Scenario: The renderer draws its graphics on the next frame, once
            Given the renderer draws a circle at 10,20 with radius 5 and the styles
                | fillStyle | red |
            And the renderer draws a polygon through 0,0 4,0 4,3 in "blue"
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | no     |
                | animate      | no     |
            And the next animation frame runs at 16 ms
            Then the canvas should have drawn
            """
            clearRect(0, 0, 300, 150)
            fillStyle = red
            beginPath()
            arc(10, 20, 5, 0, 6.283185307179586)
            fill()
            strokeStyle = blue
            lineWidth = 1
            stroke(path M0,0 L4,0 L4,3 Z)
            """
            And the renderer should have stepped at 16 ms
            And no animation frame should be waiting

        Scenario: An animating renderer asks for the next frame
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | no     |
                | animate      | yes    |
            And the next animation frame runs at 16 ms
            Then an animation frame should be waiting

        Scenario: A circle with a stroke is outlined, not filled
            Given the renderer draws a circle at 1,2 with radius 3 and the styles
                | strokeStyle | green |
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | no     |
                | animate      | no     |
            And the next animation frame runs at 16 ms
            Then the canvas should have drawn
            """
            clearRect(0, 0, 300, 150)
            strokeStyle = green
            beginPath()
            arc(1, 2, 3, 0, 6.283185307179586)
            stroke()
            """

        Scenario: Graphics can be added after the renderer is created
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | no     |
                | animate      | no     |
            And I add a polygon through 0,0 1,1 to the renderer
            And the next animation frame runs at 16 ms
            Then the canvas should have drawn
            """
            clearRect(0, 0, 300, 150)
            strokeStyle = black
            lineWidth = 1
            stroke(path M0,0 L1,1 Z)
            """

        Scenario: A renderer stretched to fit follows the window's size
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | yes    |
                | animate      | no     |
            And the window is resized to 640 by 480
            Then the "#board" canvas should be 640 by 480

        Scenario: A renderer without a selector draws on a new canvas
            When I create a renderer with the options
                | selector     |    |
                | stretchToFit | no |
                | animate      | no |
            Then the renderer's canvas should not be in the page

        Scenario: A selector that matches no canvas fails
            When I create a renderer with the options
                | selector     | main |
                | stretchToFit | no   |
                | animate      | no   |
            Then it should fail with the message: No canvas matches the selector "main"

        Scenario: The renderer draws rectangles, lines and text directly
            When I create a renderer with the options
                | selector     | #board |
                | stretchToFit | no     |
                | animate      | no     |
            And the renderer draws
                | shape     | arguments                                                         |
                | rectangle | [{ "x": 1, "y": 2, "width": 3, "height": 4 }, "red"]              |
                | line      | [{ "x": 0, "y": 0 }, { "x": 5, "y": 5 }, { "color": "blue" }]     |
                | line      | [{ "x": 0, "y": 0 }, { "x": 5, "y": 5 }, { "color": "blue", "lineWidth": 3 }] |
                | text      | ["Hi", { "x": 1, "y": 2 }]                                        |
                | text      | ["Yo", { "x": 1, "y": 2 }, { "fontSize": "9px", "color": "red" }] |
            Then the canvas should have drawn
            """
            fillStyle = red
            fillRect(1, 2, 3, 4)
            strokeStyle = blue
            lineWidth = 1
            beginPath()
            moveTo(0, 0)
            lineTo(5, 5)
            stroke()
            strokeStyle = blue
            lineWidth = 3
            beginPath()
            moveTo(0, 0)
            lineTo(5, 5)
            stroke()
            font = 16px sans-serif
            fillStyle = black
            fillText(Hi, 1, 2)
            font = 9px sans-serif
            fillStyle = red
            fillText(Yo, 1, 2)
            """
