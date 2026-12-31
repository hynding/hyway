@typescript
Feature: Pictures that move by themselves

    A picture on a board may slide, fall, burst or freeze by itself, hear a swipe, and wait in the
    cells around the board. Every motion looks the same on both boards.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body><div id="board"></div><canvas id="drawn"></canvas></body></html>
        """
        And canvases record what they draw
        And pictures load at once

    Rule: An element board has the browser play a motion

        Background:
            Given motions are recorded
            And an element board in "board"

        Scenario Outline: A picture that <does>
            When I draw a 4 by 3 scene
                | picture | at  | does   |
                | gem.svg | 1,1 | <does> |
            Then the picture "gem.svg" should go through
                """
                <first>
                <second>
                """

            Examples:
                | does                     | first                                | second               |
                | slides to 3,1            | translate: 0% 0% \| 100% 0% \| 200% 0% | 180 ms after 0 ms  |
                | nudges to 1,2 after 90 ms | translate: 0% 0% \| 0% 35% \| 0% 0% | 280 ms after 90 ms   |
                | fades in                 | opacity: 0 \| 0.5 \| 1               | 150 ms after 0 ms    |
                | falls from 1,-3          | translate: 0% -400% \| 0% -259.765% \| 0% 0% | 300 ms after 0 ms |

        Scenario: A picture that comes once stays until it has moved, whatever is drawn after it
            Given I draw a 4 by 2 scene of the moment "a find"
                | picture  | at  | does          |
                | tube.svg | 1,0 |               |
                | puff.svg | 1,0 | ripples, once |
                | pen.svg  | 2,0 |               |
            When I draw a 4 by 2 scene of the moment "a find"
                | picture  | at  | does          |
                | tube.svg | 1,1 |               |
                | puff.svg | 1,0 | ripples, once |
                | pen.svg  | 2,1 |               |
            Then nothing should move
            And the pictures should lie in the order "tube.svg, puff.svg, pen.svg"
            When I draw a 4 by 2 scene of the moment "another find"
                | picture  | at  | does          |
                | tube.svg | 1,1 |               |
                | puff.svg | 3,0 | ripples, once |
                | pen.svg  | 2,1 |               |
            Then the pictures should lie in the order "tube.svg, puff.svg, puff.svg, pen.svg"
            When the motion of the picture "puff.svg" ends
            Then the pictures should lie in the order "tube.svg, puff.svg, pen.svg"

        Scenario: A picture that would never go does not come once
            When I draw a 4 by 2 scene of the moment "a find"
                | picture  | at  | does           |
                | tube.svg | 1,0 |                |
                | puff.svg | 1,0 | breathes, once |
            Then the pictures should lie in the order "tube.svg"

        Scenario: A picture goes as far on a board of fine cells as on one of twenty
            When I draw a 200 by 100 scene
                | picture | at  | size  | does      |
                | gem.svg | 1,1 | 10x10 | floats up |
            Then the picture "gem.svg" should go through
                """
                translate: 0% 0% | 0% -17.5% | 0% -35%
                opacity: 1 | 0.75 | 0
                380 ms after 0 ms
                """

        Scenario: A picture falls longer from further off, but not as much longer
            When I draw a 4 by 3 scene
                | picture | at  | does                       |
                | gem.svg | 1,1 | falls from 1,0 after 40 ms |
            Then the picture "gem.svg" should go through
                """
                translate: 0% -100% | 0% -60.938% | 0% 0%
                150 ms after 40 ms
                """

    Rule: Some of the board's pictures hear swipes, and there are cells around it

        Background:
            Given motions are recorded
            And an element board in "board"

        Scenario: A picture may wait outside the board, in a cell's middle and half seen
            When I draw a 4 by 2 scene with 1 cell around it
                | picture  | at   | size       | opacity |
                | cell.svg | 0,0  |            |         |
                | next.svg | 1,-1 | 0.5 inside | 0.6     |
            Then the board should show
                | picture  | left     | top   | width    | height | transform |
                | cell.svg | 16.6667% | 25%   | 16.6667% | 25%    |           |
                | next.svg | 37.5%    | 6.25% | 8.33333% | 12.5%  |           |
            And the picture "next.svg" should have the opacity "0.6"
            And the board "board" should have the shape "6 / 4"
            And what reaches over the board's edges should be cut off

        Scenario Outline: A drag <what>
            When I draw a 4 by 2 scene with 1 cell around it
                | picture  | at  | pressed | swiped |
                | gem.svg  | 0,0 | press   | swipe  |
                | mark.svg | 0,0 |         |        |
                | far.svg  | 3,1 | far     |        |
            And I drag from "<from>" to "<to>" on the board "board"
            Then the page should have heard "<heard>"
            And the page should leave touches of the board "board" alone

            Examples:
                | what                                 | from    | to      | heard       |
                | to the right swipes                  | 150,150 | 190,160 | swipe right |
                | to the left swipes                   | 150,150 | 90,160  | swipe left  |
                | up swipes                            | 150,150 | 160,90  | swipe up    |
                | down swipes                          | 150,150 | 160,190 | swipe down  |
                | from what hears none does nothing    | 450,250 | 380,250 |             |

    Rule: The player may point at a board, with cells around it too

        Scenario Outline: A drag on <kind> points at every place it comes to
            Given <kind> in "<board>"
            And I draw a 4 by 2 scene that hears where the player points
            When I drag from "150,150" to "600,250" on the board "<board>"
            Then the page should have heard "0.5,0.5, 5,1.5"
            And the page should leave touches of the board "<board>" alone

            Examples:
                | kind             | board |
                | an element board | board |
                | a canvas board   | drawn |

        Scenario Outline: <what> points at nothing
            Given a canvas board in "drawn"
            And I draw a 4 by 2 scene that hears where the player points
            When the pointer comes down on the board "drawn" with <what>
            Then the page should have heard ""

            Examples:
                | what             |
                | the right button |
                | a second finger  |

        Scenario: A mouse that moves without its button points at nothing
            Given a canvas board in "drawn"
            And I draw a 4 by 2 scene that hears where the player points
            When I drag from "150,150" to "150,150" on the board "drawn"
            And the pointer moves over the page to "300,250"
            Then the page should have heard "0.5,0.5, 0.5,0.5"

        Scenario: Pointing does what the latest scene says
            Given a canvas board in "drawn"
            And I draw a 4 by 2 scene that hears where the player points
            And I draw a 4 by 2 scene
                | picture | at  |
                | gem.svg | 0,0 |
            When I drag from "150,150" to "300,250" on the board "drawn"
            Then the page should have heard ""

    Rule: A canvas board draws a motion frame by frame

        Background:
            Given a canvas board in "drawn"

        Scenario: A picture freezes, and stays frozen without starting over
            Given I draw a 1 by 1 scene
                | picture | at  | does               |
                | gem.svg | 0,0 | freezes after 80 ms |
            Then the frame at 1000 ms should draw
                """
                clearRect(0, 0, 32, 32)
                drawImage(copy of gem.svg, 0, 0)
                """
            And the frame at 1600 ms should draw
                """
                clearRect(0, 0, 32, 32)
                save()
                translate(16, 16)
                rotate(-0.12217304763960307)
                scale(0.9, 0.9)
                filter = grayscale(1) brightness(0.65)
                drawImage(gem.svg, -16, -16, 32, 32)
                restore()
                """
            When I draw a 1 by 1 scene
                | picture | at  | does    |
                | gem.svg | 0,0 | freezes |
            Then no animation frame should be waiting

        Scenario: A picture that bursts swells and flares, then shrinks to nothing
            Given I draw a 1 by 1 scene
                | picture | at  | does   |
                | gem.svg | 0,0 | bursts |
            Then the frame at 1000 ms should draw
                """
                clearRect(0, 0, 32, 32)
                drawImage(copy of gem.svg, 0, 0)
                """
            And the frame at 1133 ms should draw
                """
                clearRect(0, 0, 32, 32)
                save()
                translate(16, 16)
                scale(1.22, 1.22)
                shadowColor = #fff6c2
                shadowBlur = 12.8
                drawImage(copy of gem.svg, -16, -16)
                restore()
                """
            And the frame at 1380 ms should draw
                """
                clearRect(0, 0, 32, 32)
                """

        Scenario: A picture floats up on a canvas
            Given I draw a 2 by 1 scene
                | picture | at  | does      |
                | gem.svg | 0,0 | floats up |
            And the frame at 1000 ms has been drawn
            Then the frame at 1190 ms should draw
                """
                clearRect(0, 0, 64, 32)
                save()
                globalAlpha = 0.75
                drawImage(copy of gem.svg, 0, -11.2)
                restore()
                """

        Scenario: A picture that comes once goes from a canvas when it has moved
            Given I draw a 4 by 2 scene of the moment "a find"
                | picture  | at  | does            |
                | gem.svg  | 0,0 |                 |
                | puff.svg | 1,0 | floats up, once |
            And the frame at 1000 ms has been drawn
            When I draw a 4 by 2 scene of the moment "nothing more"
                | picture | at  |
                | gem.svg | 2,0 |
            Then the frame at 1190 ms should draw
                """
                clearRect(0, 0, 128, 64)
                drawImage(copy of gem.svg, 64, 0)
                save()
                globalAlpha = 0.75
                drawImage(copy of puff.svg, 32, -11.2)
                restore()
                """
            And the frame at 1380 ms should draw
                """
                clearRect(0, 0, 128, 64)
                drawImage(copy of gem.svg, 64, 0)
                """
            And no animation frame should be waiting

        Scenario: A picture ripples on a canvas
            Given I draw a 2 by 1 scene
                | picture | at  | does    |
                | gem.svg | 0,0 | ripples |
            And the frame at 1000 ms has been drawn
            Then the frame at 1120 ms should draw
                """
                clearRect(0, 0, 64, 32)
                save()
                translate(16, 16)
                scale(0.75, 0.75)
                globalAlpha = 0.5
                drawImage(gem.svg, -16, -16, 32, 32)
                restore()
                """

        Scenario: A picture that blows up grows, turns and flares as it fades
            Given I draw a 1 by 1 scene
                | picture | at  | does    |
                | gem.svg | 0,0 | blows up |
            And the frame at 1000 ms has been drawn
            Then the frame at 1120 ms should draw
                """
                clearRect(0, 0, 32, 32)
                save()
                translate(16, 16)
                rotate(-0.6981317007977318)
                scale(1.225, 1.225)
                globalAlpha = 0.75
                shadowColor = #fff6c2
                shadowBlur = 9.600000000000001
                drawImage(copy of gem.svg, -16, -16)
                restore()
                """

        Scenario: A picture that slides is where it goes to at the end
            Given I draw a 2 by 1 scene
                | picture | at  | does          |
                | gem.svg | 0,0 | slides to 1,0 |
            And the frame at 1000 ms has been drawn
            Then the frame at 1180 ms should draw
                """
                clearRect(0, 0, 64, 32)
                drawImage(copy of gem.svg, 32, 0)
                """
            And no animation frame should be waiting

        Scenario: A picture that breathes never stops
            Given I draw a 1 by 1 scene
                | picture | at  | does     |
                | gem.svg | 0,0 | breathes |
            And the frame at 1000 ms has been drawn
            Then the frame at 1650 ms should draw
                """
                clearRect(0, 0, 32, 32)
                save()
                translate(16, 15.2)
                scale(0.965, 0.965)
                drawImage(copy of gem.svg, -16, -16)
                restore()
                """
            And an animation frame should be waiting

        Scenario: A drag swipes on a canvas too, and a click presses
            Given I draw a 4 by 2 scene with 1 cell around it
                | picture | at  | pressed | swiped |
                | gem.svg | 0,0 | press   | swipe  |
            When I drag from "150,150" to "190,150" on the board "drawn"
            And I drag from "150,150" to "155,150" on the board "drawn"
            Then the page should have heard "swipe right, press"
            And the board "drawn" should have the shape "6 / 4"
