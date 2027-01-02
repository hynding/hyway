@editor
Feature: The hyway editor
  A page that edits a game's hyway files with the toolchain running beside them: what they write is
  shown as they are typed, problems are at their lines, and phrases are offered where they fit.

  Rule: a game's files are open to edit, with what they write beside them

    Scenario: opening a file by its address
      Given the editor is open at "games/snake/hyway/movement.hyway"
      Then the open file should be "games/snake/hyway/movement.hyway"
      And the hyway file should be coloured as the site colours it
      And the outline should list "new game, start, toggle pause, take queued direction, next head, tick, Scenarios, Notes"
      And the status should be "36 files written out, 0 changed"
      And the written-out file should be "typescript/src/index.ts"
      And the written-out code should be the file of the project

    Scenario: every game can be written out here
      Given the editor is open at ""
      Then each game of the project should be written out with no problems

    Scenario: a change is written out as it is typed
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set score to 0" to "set score to 7"
      Then the status should be "36 files written out, 2 changed"
      And the changed lines of the written-out code should hold "score: 7"
      When I look at the written-out file "rust/src/lib.rs"
      Then the changed lines of the written-out code should hold "score: 7"

    Scenario: a picture is shown as it is drawn
      Given the editor is open at "games/snake/hyway/pictures.hyway"
      When I look at the written-out file "ui/svg/food.svg"
      Then a picture should be shown

  Rule: what is wrong is said at its line

    Scenario: a problem, and its way out
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "do take queued direction" to "do take a direction"
      Then the problems should be:
        | movement.hyway:62 | hyway cannot find an item called "take a direction" |
      And line 62 should be marked
      And the status should be "Not written out"
      When I change "do take a direction" to "do take queued direction"
      Then there should be no problems
      And the status should be "36 files written out, 0 changed"

    Scenario: a problem in another file opens it
      Given the editor is open at "games/snake/hyway/game.hyway"
      When I change "food: grid point or nothing" to "food: count or nothing"
      And I choose the problem of "eating.hyway:38"
      Then the open file should be "games/snake/hyway/eating.hyway"
      And line 38 should be marked

    Scenario: a warning leaves the game written out
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set snake to each _offset_ in 0 up to initial length as a grid point with x -> head column - offset, y -> row" to "set snake to each _next head_ in 0 up to initial length as a grid point with x -> head column - next head, y -> row"
      Then the problems should be:
        | movement.hyway:14 | Warning: the name "next head" hides the function "next head" here: give it another name |
      And line 14 should be marked as a warning
      And the status should be "36 files written out, 2 changed"

  Rule: the game is tried as it is written here

    Scenario: the scenarios of every game hold here
      Given the editor is open at ""
      Then the scenarios of each game of the project should all hold

    Scenario: a scenario that no longer holds is a problem at its step
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set score to 0" to "set score to 7"
      Then the problems should be:
        | eating.hyway:54 | eating grows the snake and scores: expected 10, got 17 |
      And the status should be "36 files written out, 2 changed"
      And the scenarios should be "16 of 17"
      And the scenarios should be listed from:
        | eating.hyway:54     | ✗ eating grows the snake and scores: expected 10, got 17 |
        | collisions.hyway:15 | ✓ hitting a wall loses                                   |
      When I change "set score to 7" to "set score to 0"
      Then there should be no problems
      And the scenarios should be "17 of 17"

    Scenario: a step that nothing gives a meaning
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "When I toggle pause" to "When I look away"
      Then the problems should be:
        | movement.hyway:112 | hyway cannot find the step "When I look away" |

    Scenario: playing a change
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set score to 0" to "set score to 7"
      And I look at "Play"
      Then the game should show the score "7"
      When I press "ArrowUp"
      Then nothing should cover the game's board
      When I look at "Scenarios"
      And I look at "Play"
      Then the game should be covered by "Paused"

    Scenario: a game with problems stays as it was last written
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I look at "Play"
      Then the game should show the score "0"
      When I change "do take queued direction" to "do take a direction"
      Then the game should be noted "As last written: fix the problems to try your changes."
      And the game should show the score "0"

  Rule: phrases are offered where they fit

    Scenario: choosing what is offered
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I type "do tog" on a line after "set score to 0"
      Then "toggle pause" should be offered
      When I choose what is offered
      Then the hyway file should hold the line "    do toggle pause"

  Rule: changes stay in the browser until they are undone

    Scenario: coming back to a changed file
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set score to 0" to "set score to 7"
      And I open the editor again
      Then the hyway file should hold the line "    set score to 7"
      And the changes should be "games/snake/hyway/movement.hyway"
      When I undo the change of "games/snake/hyway/movement.hyway"
      Then the hyway file should hold the line "    set score to 0"
      And the changes should be ""

    Scenario: laying a file out
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I change "set score to 0" to "And Set score to 0"
      And I format the file
      Then the hyway file should hold the line "    set score to 0"
      And the changes should be ""

    Scenario: starting a topic
      Given the editor is open at "games/snake/hyway/movement.hyway"
      When I add the topic "slow motion"
      Then the open file should be "games/snake/hyway/slow-motion.hyway"
      And the hyway file should hold the line "# Snake slow motion"
      And the change of "games/snake/hyway/slow-motion.hyway" should open on GitHub as a new file
      When I undo the change of "games/snake/hyway/slow-motion.hyway"
      Then the open file should be "games/snake/hyway/game.hyway"
