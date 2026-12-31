@parity
Feature: Engine parity
  Every game runs on a TypeScript engine and on a Rust one compiled to WebAssembly. Given the same
  random numbers and the same play, a player cannot tell which of the two is running.

  Rule: a game's engines answer alike

    Scenario Outline: <game> plays the same on both engines
      Given both engines of "<game>"
      When <games> games of <actions> random actions are played on both
      Then both engines should give the same answers and snapshots
      And the games should have been "<statuses>"

      Examples:
        | game             | games | actions | statuses                     |
        | 2048             | 20    | 1000    | playing, lost                |
        | snake            | 40    | 1000    | ready, playing, paused, lost |
        | runner           | 40    | 1000    | ready, playing, paused, lost |
        | match-tile-group | 40    | 300     | playing, over                |
        | ice-slide        | 30    | 120     | playing, won                 |
        | queue-sort       | 60    | 150     | playing, solved, stuck       |
        | shepherd         | 20    | 60      | playing, won, lost, tied     |
        | inner-circle     | 40    | 1000    | ready, playing, paused, lost |

  Rule: a game's pages show the same

    Scenario Outline: <game> shows the same on both engines in <renderer>
      Given the "<renderer>" page of "<game>" on both engines
      When <plays> random plays are made on both
      Then both pages should show the same after each play
      And the board should have shown at least <views> views
      And neither page should report an error

      Examples:
        | game             | renderer     | plays | views |
        | 2048             | dom-elements | 60    | 30    |
        | 2048             | dom-canvas   | 60    | 30    |
        | snake            | dom-elements | 60    | 15    |
        | snake            | dom-canvas   | 60    | 15    |
        | runner           | dom-elements | 60    | 15    |
        | runner           | dom-canvas   | 60    | 15    |
        | match-tile-group | dom-elements | 40    | 10    |
        | match-tile-group | dom-canvas   | 40    | 20    |
        | ice-slide        | dom-elements | 40    | 10    |
        | ice-slide        | dom-canvas   | 40    | 10    |
        | queue-sort       | dom-elements | 40    | 10    |
        | queue-sort       | dom-canvas   | 40    | 10    |
        | shepherd         | dom-elements | 40    | 15    |
        | shepherd         | dom-canvas   | 40    | 15    |
        | inner-circle     | dom-elements | 60    | 30    |
        | inner-circle     | dom-canvas   | 60    | 30    |

    Scenario Outline: match-tile-group clears tiles alike in <renderer> with <settings>
      Given the "<renderer>" page of "match-tile-group" on both engines with the settings "<settings>"
      When 30 random plays are made on both
      Then both pages should show the same after each play
      And the score should have been above 0
      And neither page should report an error

      Examples:
        | renderer     | settings                                                                 |
        | dom-elements | width=5&height=5&tileKinds=3&moveLimit=none&sides=top,left               |
        | dom-canvas   | width=6&height=5&tileKinds=3&boxMatches=1&explodingBoxes=1&blastRadius=2 |
