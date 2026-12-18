@typescript @rust
Feature: Sorting critters
    The player and the shepherd each say what the waiting critter is: the left herd, the right herd,
    or a stray. A right answer scores a point. A herd critter then joins its pen, and the shepherd
    learns from it next time.

    Background:
        Given the pens
            | pen   | size | hue  | spots |
            | left  | 0.20 | 0.20 | 0.20  |
            | left  | 0.25 | 0.22 | 0.18  |
            | left  | 0.18 | 0.25 | 0.22  |
            | left  | 0.22 | 0.18 | 0.25  |
            | left  | 0.21 | 0.23 | 0.19  |
            | right | 0.80 | 0.80 | 0.80  |
            | right | 0.75 | 0.78 | 0.82  |
            | right | 0.82 | 0.75 | 0.78  |
            | right | 0.78 | 0.82 | 0.75  |
            | right | 0.79 | 0.77 | 0.81  |

    Scenario Outline: a herd critter joins its pen and scores whoever picked its pen
        Given a seeded random with seed <seed>
        And the critter is a "right" critter that looks like "0.79,0.79,0.79"
        When I sort the critter into "<choice>"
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
        Given a seeded random with seed <seed>
        And the critter is a "stray" critter that looks like "0.95,0.05,0.5"
        When I sort the critter into "left"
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
        Given a seeded random with seed <seed>
        And the options
            | rounds | 1 |
        And the critter is a "<kind>" critter that looks like "0.21,0.21,0.21"
        When I sort the critter into "<choice>"
        Then the game should be "<status>"
        And the events should be "<events>"

        Examples:
            | seed | kind  | choice | status | events              |
            | 1    | left  | left   | tied   | sorted,penned,over  |
            | 1    | left  | right  | lost   | sorted,penned,over  |
            | 1    | stray | stray  | won    | sorted,over         |

    Scenario Outline: sorting once the game is over changes nothing
        Given a seeded random with seed <seed>
        And the options
            | rounds | 1 |
        And the critter is a "left" critter that looks like "0.21,0.21,0.21"
        When I sort the critter into "left"
        And I sort the critter into "left"
        Then the events should be ""
        And the scores should be 1 for me and 1 for the shepherd

        Examples:
            | seed |
            | 1    |

    Scenario Outline: a game needs a critter in each pen
        Given a seeded random with seed <seed>
        And the critter is a "left" critter that looks like "0.2,0.2,0.2"
        Then starting from only the "left" pen should fail with "both pens need at least one critter"

        Examples:
            | seed |
            | 1    |
