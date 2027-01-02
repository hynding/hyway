@vscode
Feature: The hyway extension for VS Code
  Hyway files are written in VS Code with the toolchain running beside them: problems are at their
  lines as they are typed, phrases are offered where they fit, and files are laid out as
  `hyway format` lays them out. The scenarios run in VS Code itself, with the extension installed
  from the file the build makes.

  Rule: what is wrong is said at its line

    Scenario: a problem, and its way out
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I change "do take queued direction" to "do take a direction"
      Then the problems should be:
        | movement.hyway:62 | hyway cannot find an item called "take a direction" |
      And the words "do take a direction" should be marked
      When I change "do take a direction" to "do take queued direction"
      Then there should be no problems

    Scenario: an event that the game does not have
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I change "emit move with head -> next, tail" to "emit moved with head -> next, tail"
      Then the words "emit moved with head -> next, tail" should be marked

    Scenario: a warning
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I change "set snake to each _offset_ in 0 up to initial length as a grid point with x -> head column - offset, y -> row" to "set snake to each _next head_ in 0 up to initial length as a grid point with x -> head column - next head, y -> row"
      Then the problems should be:
        | movement.hyway:14 | Warning: the name "next head" hides the function "next head" here: give it another name |

    Scenario: a problem in a file that is not open
      Given the hyway file "games/snake/hyway/game.hyway" is open
      When I change "food: grid point or nothing" to "food: count or nothing"
      Then the problems should be:
        | eating.hyway:38   | hyway cannot write "set food to spot": the value is a grid point, not a count |
        | movement.hyway:24 | hyway cannot write "set food to spot": the value is a grid point, not a count |

    Scenario: a file that something else changes
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When "games/snake/hyway/eating.hyway" is changed on disk from "set food to spot" to "place food at spot"
      Then the problems should be:
        | eating.hyway:38 | hyway cannot read this sentence yet: "place food at spot" |

    Scenario: a wrapping that a game calls
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When "languages/hyway/core/data-structures/grids/point-in-grid.hyway" is changed on disk from "# point in grid" to "# point on grid"
      Then the problems should be:
        | movement.hyway:53 | hyway cannot find the typescript export of "point in grid" |

  Rule: phrases are offered where they fit

    Scenario: choosing what is offered
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I type "do tog" on a line after "set score to 0"
      Then "toggle pause" should be offered first
      When I choose what is offered first
      Then the hyway file should hold the line "    do toggle pause"

    Scenario: a step with something to fill in
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I type "And the game ticks _" on a line after "When I toggle pause"
      Then "the game ticks _times_ times" should be offered first
      When I choose what is offered first
      Then "times" should be selected

    Scenario: a wrapping is offered what every game is
      Given the hyway file "languages/hyway/core/data-structures/grids/point-in-grid.hyway" is open
      When I type "And _place_ is *grid poi" on a line after "Where _point_ is *grid point*"
      Then "grid point*" should be offered first

  Rule: a file can be laid out, looked over and read

    Scenario: laying a file out
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      When I change "set score to 0" to "And Set score to 0"
      And I format the file
      Then the hyway file should hold the line "    set score to 0"

    Scenario: a file that cannot be read is left as it is
      Given the hyway file "games/snake/hyway/game.hyway" is open
      When I change "food: grid point or nothing" to "food: 'grid point"
      And I format the file
      Then the hyway file should hold the line "    food: 'grid point"

    Scenario: a file's headings
      Given the hyway file "games/snake/hyway/movement.hyway" is open
      Then the outline should list "new game, start, toggle pause, take queued direction, next head, tick, Scenarios, Notes" under "Snake movement"
