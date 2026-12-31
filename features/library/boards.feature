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

        Scenario: A picture may lie between cells, be of another size and have its middle there
            When I draw a 4 by 2 scene
                | picture  | at      | size          |
                | tube.svg | 0.5,0   | 1x2           |
                | ring.svg | 2.5,1.5 | 0.5x1 centred |
                | gem.svg  | 2,0     | 2             |
            Then the board should show
                | picture  | left   | top | width | height | transform |
                | tube.svg | 12.5%  | 0%  | 25%   | 100%   |           |
                | ring.svg | 56.25% | 50% | 12.5% | 50%    |           |
                | gem.svg  | 50%    | 0%  | 50%   | 100%   |           |

        Scenario: A picture may stand on a place, its middle over it
            When I draw a 4 by 2 scene
                | picture  | at    | size           |
                | tree.svg | 1.5,2 | 0.5x1 standing |
            Then the board should show
                | picture  | left   | top | width | height | transform |
                | tree.svg | 31.25% | 50% | 12.5% | 50%    |           |

        Scenario: One frame of a picture shows, and only that changes with the next
            Given I draw a 4 by 2 scene
                | picture  | at  | frame  |
                | walk.svg | 0,0 | 1 of 3 |
                | sign.svg | 1,0 | 0 of 1 |
                | food.svg | 3,1 |        |
            Then the board's backgrounds should be
                | picture  | size      | place   |
                | walk.svg | 300% 100% | 50% 0px |
                | sign.svg | 100% 100% | 0% 0px  |
                | food.svg |           |         |
            When I draw a 4 by 2 scene
                | picture  | at  | frame  |
                | walk.svg | 0,0 | 2 of 3 |
                | sign.svg | 1,0 | 0 of 1 |
                | food.svg | 3,1 | 1 of 2 |
            Then the board's backgrounds should be
                | picture  | size      | place    |
                | walk.svg | 300% 100% | 100% 0px |
                | sign.svg | 100% 100% | 0% 0px   |
                | food.svg | 200% 100% | 100% 0px |
            And the board should have made 3 images

        Scenario: A picture that shows whole again is no background
            Given I draw a 1 by 1 scene
                | picture  | at  | frame  |
                | walk.svg | 0,0 | 1 of 3 |
            When I draw a 1 by 1 scene
                | picture  | at  |
                | food.svg | 0,0 |
            Then the board's backgrounds should be
                | picture  | size | place |
                | food.svg |      |       |

        Scenario Outline: A picture that scrolls <by> cells is repeated across the board
            When I draw a 4 by 2 scene
                | picture   | at     | size  | scrolled |
                | hills.svg | <at>,1 | 1x0.5 | <by>     |
            Then the board should show
                | picture   | left | top | width | height | transform             |
                | hills.svg | 0%   | 50% | 125%  | 25%    | translateX(<shifted>) |
            And the board's backgrounds should be
                | picture   | size     | place  |
                | hills.svg | 20% 100% | 0% 0px |
            And what reaches over the board's edges should be cut off

            Examples:
                | at   | by    | shifted |
                | 0    | 0     | 0%      |
                | 0    | 0.25  | -5%     |
                | 0    | 3     | 0%      |
                | 0    | 10.75 | -15%    |
                | 0    | -0.25 | -15%    |
                | 0.25 | 0     | -15%    |

        Scenario: A picture with a name that can be pressed is a button, and any other an image
            Given I draw a 4 by 2 scene
                | picture  | at  | name    | pressed  |
                | tube.svg | 0,0 | Tube 1  | tube one |
                | item.svg | 0,0 |         | item     |
                | dot.svg  | 0,0 |         |          |
                | gem.svg  | 1,0 | One gem |          |
            Then the board's pictures should be
                | picture  | is     | name    |
                | tube.svg | button | Tube 1  |
                | item.svg | image  |         |
                | dot.svg  | image  |         |
                | gem.svg  | image  | One gem |
            And a press should go through the pictures "dot.svg, gem.svg"
            When I press the picture "tube.svg"
            And I press the picture "item.svg"
            Then the page should have heard "tube one, item"

        Scenario: A press does what the latest scene says, though nothing else changed
            Given I draw a 4 by 2 scene
                | picture  | at  | pressed |
                | tube.svg | 0,0 | pick    |
            And I draw a 4 by 2 scene
                | picture  | at  | pressed |
                | tube.svg | 0,0 | pour    |
            When I press the picture "tube.svg"
            Then the page should have heard "pour"

        Scenario: A picture that can no longer be pressed is an image again
            Given I draw a 4 by 2 scene
                | picture  | at  | name | pressed |
                | tube.svg | 0,0 | Tube | pick    |
            When I draw a 4 by 2 scene
                | picture  | at  | name | pressed |
                | tube.svg | 1,0 | Tube |         |
            Then the board's pictures should be
                | picture  | is    | name |
                | tube.svg | image | Tube |

        Scenario: A picture's blanks are filled, and its file is read once
            Given the page reads the scenario's files
            And the file "critter.svg" reads:
                """
                <svg fill="hsl({hue})">{mark}</svg>
                """
            When I draw a 4 by 2 scene
                | picture     | at  | blanks          |
                | critter.svg | 0,0 | hue=120 mark=<& |
                | critter.svg | 1,0 | hue=7 mark=!    |
            And the files have been read
            Then the board should show
                | picture                                 | left | top | width | height | transform |
                | <svg fill="hsl(120)">&lt;&amp;</svg> | 0%   | 0%  | 25%   | 50%    |           |
                | <svg fill="hsl(7)">!</svg>              | 25%  | 0%  | 25%   | 50%    |           |
            And the page should have heard "read critter.svg"

    Rule: Pictures move on an element board when the scene says how long a slide takes

        Background:
            Given motions are recorded
            And an element board in "board"

        Scenario: A picture with an id slides to its new cell and one that pops in grows there
            Given I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture  | at  | id |
                | ice.svg  | 0,0 |    |
                | tile.svg | 0,1 | 7  |
            Then nothing should move
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture  | at  | id | motion  |
                | ice.svg  | 1,0 |    |         |
                | tile.svg | 2,1 | 7  | pops in |
                | new.svg  | 3,1 | 8  | pops in |
            Then the pictures should move
                """
                tile.svg: left 0% to 50%, top 50% to 50% in 200 ms
                new.svg: scale 0.4 to 1 in 180 ms
                """
            And the board should show
                | picture  | left | top | width | height | transform |
                | ice.svg  | 25%  | 0%  | 25%   | 50%    |           |
                | tile.svg | 50%  | 50% | 25%   | 50%    |           |
                | new.svg  | 75%  | 50% | 25%   | 50%    |           |

        Scenario: A picture fades once the one that slides reaches it, under what lay on it
            Given I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    | motion    |
                | left.svg  | 1,0 |       | fades out |
                | ice.svg   | 0,0 |       |           |
                | gem.svg   | 2,0 |       | fades out |
                | far.svg   | 2,1 |       | fades out |
                | piece.svg | 0,0 | piece |           |
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | ice.svg   | 0,0 |       |
                | piece.svg | 3,0 | piece |
            Then the pictures should move
                """
                left.svg: opacity 1 to 0, scale 1 to 1.6 in 150 ms after 100 ms
                gem.svg: opacity 1 to 0, scale 1 to 1.6 in 150 ms after 200 ms
                far.svg: opacity 1 to 0, scale 1 to 1.6 in 150 ms after 0 ms
                piece.svg: left 0% to 75%, top 0% to 0% in 300 ms
                """
            And the pictures should lie in the order "left.svg, ice.svg, gem.svg, far.svg, piece.svg"
            When the motion of the picture "gem.svg" ends
            Then the pictures should lie in the order "left.svg, ice.svg, far.svg, piece.svg"

        Scenario: A motion goes on while the next scene leaves its picture alone
            Given I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    | motion    |
                | gem.svg   | 1,0 |       | fades out |
                | piece.svg | 0,0 | piece |           |
            And I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | piece.svg | 3,0 | piece |
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | piece.svg | 3,0 | piece |
            Then nothing should move
            And the pictures should lie in the order "gem.svg, piece.svg"

        Scenario Outline: Everything is where it belongs at once when <what>
            Given I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    | motion    |
                | gem.svg   | 1,0 |       | fades out |
                | piece.svg | 0,0 | piece |           |
            And I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | piece.svg | 3,0 | piece |
            When I draw a <scene>
                | picture   | at  | id    | motion  |
                | piece.svg | 1,1 | piece |         |
                | new.svg   | 0,0 | new   | pops in |
            Then the motion of the picture "piece.svg" should be cut short
            And the pictures should lie in the order "piece.svg, new.svg"

            Examples:
                | what                       | scene                                     |
                | the scene does not move    | 4 by 2 scene                              |
                | the board has another size | 3 by 2 scene that slides at 100 ms a cell |

        Scenario: A picture that comes to lie elsewhere among the others keeps its image
            Given I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture | at  | id |
                | a.svg   | 0,0 | 1  |
                | b.svg   | 1,0 | 2  |
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture | at  | id |
                | b.svg   | 1,0 | 2  |
                | a.svg   | 0,0 | 1  |
            Then the pictures should lie in the order "b.svg, a.svg"
            And the board should have made 2 images
            And nothing should move

        Scenario: A picture drops into its place, and one shakes or glows whenever its scene says so
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture  | at  | size | motion   |
                | item.svg | 0,0 | 1x2  | drops in |
                | tube.svg | 1,0 | 2x2  | shakes   |
                | pen.svg  | 3,0 |      | glows    |
            Then the pictures should move
                """
                item.svg: translate 0 -62.5% to 0 0 in 320 ms
                tube.svg: translate 0 to 6% to -6% to 6% to -6% to 6% to -6% to 0 in 320 ms
                pen.svg: filter drop-shadow(0 0 0px #a6f4c5) to drop-shadow(0 0 0px #a6f4c5) in 600 ms
                """
            When I draw a 4 by 2 scene that slides at 100 ms a cell
                | picture  | at  | size | motion   |
                | item.svg | 0,0 | 1x2  | drops in |
                | tube.svg | 1,0 | 2x2  | shakes   |
                | pen.svg  | 3,0 |      |          |
            Then the pictures should move
                """
                tube.svg: translate 0 to 6% to -6% to 6% to -6% to 6% to -6% to 0 in 320 ms
                """

        Scenario: A moment that is shown again neither shakes nor glows again
            Given I draw a 4 by 2 scene of the moment "a pour"
                | picture  | at  | motion |
                | tube.svg | 1,0 | shakes |
            When I draw a 4 by 2 scene of the moment "a pour"
                | picture  | at  | motion |
                | tube.svg | 1,0 | shakes |
            Then nothing should move
            When I draw a 4 by 2 scene of the moment "another pour"
                | picture  | at  | motion |
                | tube.svg | 1,0 | shakes |
            Then the pictures should move
                """
                tube.svg: translate 0 to 12% to -12% to 12% to -12% to 12% to -12% to 0 in 320 ms
                """

        Scenario: What a picture does goes on while it moves about in the same moment
            Given I draw a 4 by 2 scene of the moment "a pour"
                | picture  | at  | motion |
                | tube.svg | 1,0 | glows  |
            And the motion of the picture "tube.svg" has gone on for 250 ms
            When I draw a 4 by 2 scene of the moment "a pour"
                | picture  | at    | motion |
                | tube.svg | 1.5,0 | glows  |
            Then the motion of the picture "tube.svg" should go on from 250 ms
            When I draw a 4 by 2 scene of the moment "a pour"
                | picture  | at  | motion |
                | tube.svg | 2,0 |        |
            Then nothing should move

    Rule: Pictures move on a canvas board, frame by frame

        Background:
            Given a canvas board in "drawn"

        Scenario: A picture drops, another shakes and a third glows
            When I draw a 3 by 2 scene that slides at 100 ms a cell
                | picture  | at  | motion   |
                | item.svg | 0,1 | drops in |
                | tube.svg | 1,0 | shakes   |
                | pen.svg  | 2,0 | glows    |
            Then the frame at 0 ms should draw
                """
                clearRect(0, 0, 96, 64)
                drawImage(copy of item.svg, 0, -8)
                drawImage(copy of tube.svg, 32, 0)
                save()
                translate(80, 16)
                shadowColor = #a6f4c5
                shadowBlur = 19.2
                drawImage(copy of pen.svg, -16, -16)
                restore()
                """
            And the frame at 600 ms should draw
                """
                clearRect(0, 0, 96, 64)
                drawImage(copy of item.svg, 0, 32)
                drawImage(copy of tube.svg, 32, 0)
                drawImage(copy of pen.svg, 64, 0)
                """
            And no animation frame should be waiting

        Scenario: A picture slides, another fades and a third pops in
            Given I draw a 4 by 1 scene that slides at 100 ms a cell
                | picture   | at  | id    | motion    |
                | gem.svg   | 1,0 |       | fades out |
                | piece.svg | 0,0 | piece |           |
            Then no animation frame should be waiting
            When I draw a 4 by 1 scene that slides at 100 ms a cell
                | picture   | at  | id    | motion  |
                | piece.svg | 2,0 | piece |         |
                | new.svg   | 3,0 | new   | pops in |
            Then the frame at 1000 ms should draw
                """
                clearRect(0, 0, 128, 32)
                drawImage(copy of gem.svg, 32, 0)
                drawImage(copy of piece.svg, 0, 0)
                save()
                translate(112, 16)
                scale(0.4, 0.4)
                drawImage(copy of new.svg, -16, -16)
                restore()
                """
            And the frame at 1175 ms should draw
                """
                clearRect(0, 0, 128, 32)
                save()
                translate(48, 16)
                scale(1.3, 1.3)
                globalAlpha = 0.5
                drawImage(copy of gem.svg, -16, -16)
                restore()
                drawImage(copy of piece.svg, 56, 0)
                save()
                translate(112, 16)
                scale(0.9833333333333333, 0.9833333333333333)
                drawImage(copy of new.svg, -16, -16)
                restore()
                """
            And the frame at 1400 ms should draw
                """
                clearRect(0, 0, 128, 32)
                drawImage(copy of piece.svg, 64, 0)
                drawImage(copy of new.svg, 96, 0)
                """
            And no animation frame should be waiting

        Scenario: A picture that arrives while another moves does not hold it up
            Given the picture "late.svg" is still loading
            And I draw a 2 by 1 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | late.svg  | 0,0 |       |
                | piece.svg | 0,0 | piece |
            And I draw a 2 by 1 scene that slides at 100 ms a cell
                | picture   | at  | id    |
                | late.svg  | 0,0 |       |
                | piece.svg | 1,0 | piece |
            When the picture "late.svg" arrives
            Then the frame at 500 ms should draw
                """
                clearRect(0, 0, 64, 32)
                drawImage(copy of late.svg, 0, 0)
                drawImage(copy of piece.svg, 0, 0)
                """
            And an animation frame should be waiting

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

        Scenario: A picture may lie between cells, be of another size and have its middle there
            When I draw a 4 by 2 scene
                | picture  | at    | size          |
                | tube.svg | 0.5,0 | 1x2           |
                | ring.svg | 2.5,1 | 0.5x1 centred |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 128, 64)
                drawImage(tube.svg, 16, 0, 32, 64)
                drawImage(ring.svg, 72, 16, 16, 32)
                """

        Scenario: One frame of a picture is drawn, turned like a whole one
            When I draw a 4 by 2 scene
                | picture  | at  | size         | frame  | turn |
                | walk.svg | 1,2 | 1x2 standing | 1 of 3 |      |
                | walk.svg | 2,0 |              | 2 of 3 | 180  |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 128, 64)
                drawImage(walk.svg, 40, 0, 40, 40, 16, 0, 32, 64)
                save()
                translate(80, 16)
                rotate(3.141592653589793)
                drawImage(walk.svg, 80, 0, 40, 40, -16, -16, 32, 32)
                restore()
                """

        Scenario: A picture that scrolls is repeated across the canvas, each copy over the seam
            When I draw a 4 by 2 scene
                | picture   | at  | size | scrolled |
                | hills.svg | 0,1 | 2x1  | 5        |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 128, 64)
                drawImage(hills.svg, -32, 32, 65, 32)
                drawImage(hills.svg, 32, 32, 65, 32)
                drawImage(hills.svg, 96, 32, 65, 32)
                """

        Scenario Outline: A click presses the topmost picture there that can be pressed
            Given I draw a 4 by 2 scene
                | picture  | at  | size | pressed |
                | wide.svg | 0,0 | 4x1  | wide    |
                | tube.svg | 1,0 |      | tube    |
                | item.svg | 1,0 |      |         |
            And the "drawn" canvas is shown 400 by 200
            When I click the "drawn" canvas at <point>
            Then the page should have heard "<heard>"

            Examples:
                | point   | heard |
                | 150,50  | tube  |
                | 250,50  | wide  |
                | 150,150 |       |

        Scenario: A picture keeps how it looked until its new look has arrived
            Given I draw a 1 by 1 scene
                | picture | at  |
                | one.svg | 0,0 |
            And the picture "two.svg" is still loading
            When I draw a 1 by 1 scene
                | picture | at  |
                | two.svg | 0,0 |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 32, 32)
                drawImage(one.svg, 0, 0, 32, 32)
                clearRect(0, 0, 32, 32)
                drawImage(copy of one.svg, 0, 0)
                """

        Scenario: A picture that is drawn alike again is copied, and not read from its file each time
            When I draw a 4 by 2 scene
                | picture  | at  | size | turn | frame  |
                | cell.svg | 0,0 |      |      |        |
                | cell.svg | 1,0 |      |      |        |
                | cell.svg | 2,0 |      |      |        |
                | cell.svg | 0,0 | 2    |      |        |
                | cell.svg | 3,0 |      | 90   |        |
                | walk.svg | 0,1 |      |      | 0 of 3 |
                | walk.svg | 1,1 |      |      | 1 of 3 |
                | walk.svg | 2,1 |      |      | 1 of 3 |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 128, 64)
                drawImage(cell.svg, 0, 0, 32, 32)
                drawImage(copy of cell.svg, 32, 0)
                drawImage(copy of cell.svg, 64, 0)
                drawImage(cell.svg, 0, 0, 64, 64)
                save()
                translate(112, 16)
                rotate(1.5707963267948966)
                drawImage(cell.svg, -16, -16, 32, 32)
                restore()
                drawImage(walk.svg, 0, 0, 40, 40, 0, 32, 32, 32)
                drawImage(walk.svg, 40, 0, 40, 40, 32, 32, 32, 32)
                drawImage(copy of walk.svg, 64, 32)
                """

        Scenario: A still picture between pixels is as sharp from its copy as from its file
            Given I draw a 2 by 1 scene
                | picture  | at        |
                | gem.svg  | 0.515625,0 |
            When I draw a 2 by 1 scene
                | picture  | at        |
                | gem.svg  | 0.515625,0 |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 64, 32)
                drawImage(gem.svg, 16.5, 0, 32, 32)
                clearRect(0, 0, 64, 32)
                drawImage(copy of gem.svg from 0.5,0, 16, 0)
                """

        Scenario: A copy is let go of once a scene goes without it
            Given I draw a 1 by 1 scene
                | picture | at  |
                | one.svg | 0,0 |
            And I draw a 1 by 1 scene
                | picture | at  |
                | two.svg | 0,0 |
            When I draw a 1 by 1 scene
                | picture | at  |
                | one.svg | 0,0 |
            Then the canvas should have drawn
                """
                clearRect(0, 0, 32, 32)
                drawImage(one.svg, 0, 0, 32, 32)
                clearRect(0, 0, 32, 32)
                drawImage(two.svg, 0, 0, 32, 32)
                clearRect(0, 0, 32, 32)
                drawImage(one.svg, 0, 0, 32, 32)
                """

        Scenario: Cells are as sharp as the canvas is shown
            Given the "drawn" canvas is 200 pixels wide on the page
            When I draw a 4 by 2 scene
                | picture  | at  | turn |
                | food.svg | 3,1 |      |
            Then the "#drawn" canvas should be 200 by 100

        Scenario: A canvas whose cells are but a measure has the pixels it is shown with
            Given the "drawn" canvas is 600 pixels wide on the page
            When I draw a 2400 by 1000 scene
                | picture | at  | size      |
                | sky.svg | 0,0 | 2400x1000 |
            Then the "#drawn" canvas should be 600 by 250

        Scenario: A canvas that is not shown yet does not grow with its cells
            When I draw a 4096 by 1000 scene
                | picture | at  | size      |
                | sky.svg | 0,0 | 4096x1000 |
            Then the "#drawn" canvas should be 2048 by 500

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
