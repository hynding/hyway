@typescript @rust
Feature: Shepherd sorting
    The player and the shepherd each say what the waiting critter is: the left herd, the right
    herd, or a stray. A right answer scores a point. A herd critter then joins its pen, and the
    shepherd learns from it next time.

    Background:
        Given the penned critters
            | kind  | look             |
            | left  | 0.20, 0.20, 0.20 |
            | left  | 0.25, 0.22, 0.18 |
            | left  | 0.18, 0.25, 0.22 |
            | left  | 0.22, 0.18, 0.25 |
            | left  | 0.21, 0.23, 0.19 |
            | right | 0.80, 0.80, 0.80 |
            | right | 0.75, 0.78, 0.82 |
            | right | 0.82, 0.75, 0.78 |
            | right | 0.78, 0.82, 0.75 |
            | right | 0.79, 0.77, 0.81 |

    Scenario Outline: a herd critter joins its pen and scores whoever picked its pen
        Given the critter is a "right" critter that looks like "0.79, 0.79, 0.79"
        When I sort the critter into "<choice>" with seed <seed>
        Then the shepherd should have chosen "right"
        And the scores should be <mine> for me and 1 for the shepherd
        And the "right" pen should have 6 critters
        And the "left" pen should have 5 critters
        And the events should be "sorted,penned"
        And the game should be at round 2 of 10

        Examples:
            | seed | choice | mine |
            | 1    | right  | 1    |
            | 2    | left   | 0    |
            | 3    | stray  | 0    |

    Scenario Outline: the shepherd turns away a critter that looks like neither herd
        Given the critter is a "stray" critter that looks like "0.95, 0.05, 0.5"
        When I sort the critter into "left" with seed <seed>
        Then the shepherd should have chosen "stray"
        And the scores should be 0 for me and 1 for the shepherd
        And the "left" pen should have 5 critters
        And the "right" pen should have 5 critters
        And the events should be "sorted"

        Examples:
            | seed |
            | 1    |
            | 2    |

    Scenario Outline: the last round ends the game, won by whoever has more right answers
        Given the options
            | rounds | 1 |
        And the critter is a "<kind>" critter that looks like "0.21, 0.21, 0.21"
        When I sort the critter into "<choice>" with seed 1
        Then the status should be "<status>"
        And the events should be "<events>"

        Examples:
            | kind  | choice | status | events             |
            | left  | left   | tied   | sorted,penned,over |
            | left  | right  | lost   | sorted,penned,over |
            | stray | stray  | won    | sorted,over        |

    Scenario: sorting once the game is over changes nothing
        Given the options
            | rounds | 1 |
        And the critter is a "left" critter that looks like "0.21, 0.21, 0.21"
        When I sort the critter into "left" with seed 1
        And I sort the critter into "left" with seed 1
        Then nothing should have happened
        And the scores should be 1 for me and 1 for the shepherd

    Scenario: a game needs a critter in each pen
        Given only the "left" pen has critters
        Then a game with these pens should fail with "both pens need at least one critter"
