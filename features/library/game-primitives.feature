@typescript @rust
Feature: Game primitives

    Scenario: merging a line packs and merges each pair once
        Given the game line "2,2,2,2"
        When I merge the game line
        Then the merged game line should be "4,4"

    Scenario: merging skips empty slots and merges leading pairs first
        Given the game line "2,,2,2"
        When I merge the game line
        Then the merged game line should be "4,2"

    Scenario: seeded random is deterministic
        Given two seeded randoms with seed 42
        Then they should produce the same sequence in [0, 1)

    Scenario Outline: a scripted random makes whole numbers turn out as its picks, over and over
        When I draw <draws> random integers below <count> from the scripted picks "<picks>"
        Then the drawn integers should be "<drawn>"

        Examples:
            | draws | count | picks | drawn     |
            | 3     | 6     | 5,0,3 | 5,0,3     |
            | 5     | 2     | 1,0   | 1,0,1,0,1 |

    Scenario: a scripted random needs a pick
        Then a scripted random with no picks should fail with "there must be at least one pick"

    Scenario Outline: a retried result is the first an attempt gives, within the attempts allowed
        When I retry at most <attempts> times an attempt that works on try <try>
        Then the retried result should be "<result>"

        Examples:
            | attempts | try | result |
            | 5        | 1   | 1      |
            | 5        | 5   | 5      |
            | 5        | 6   | none   |
            | 0        | 1   | none   |

    Scenario: direction queue rejects repeats and reversals
        Given the current direction is "right"
        When I queue the directions "left,up,up,left" with a limit of 2
        Then the direction queue should be "up,left"

    Scenario Outline: a direction's degrees turn clockwise from right
        Then the direction "<direction>" should be <degrees> degrees

        Examples:
            | direction | degrees |
            | right     | 0       |
            | down      | 90      |
            | left      | 180     |
            | up        | 270     |

    Scenario: wrapped points and ramped numbers
        Then the point -1,5 wrapped in a 4x4 grid should be 3,1
        And ramping 140 to 60 by -4 over 100 steps should give 60

    Scenario Outline: joined pairs take each item once, from the start
        When I join equal neighbours of "<items>" into pairs
        Then the joined pairs should be "<pairs>"

        Examples:
            | items     | pairs     |
            | 2,2,2,2   | 2+2,2+2   |
            | 2,2,2     | 2+2,2     |
            | 4,2,2,8,8 | 4,2+2,8+8 |
            | 1         | 1         |
            |           |           |

    Scenario: sorted items go from the lowest place to the highest and keep the order of equals
        When I sort "ccc,a,bb,d" by length
        Then the sorted items should be "a,d,bb,ccc"

    Scenario Outline: grid neighbours share an edge
        Then the points <first> and <second> should be neighbours: <answer>

        Examples:
            | first | second | answer |
            | 1,1   | 1,2    | yes    |
            | 1,1   | 0,1    | yes    |
            | 1,1   | 1,1    | no     |
            | 1,1   | 2,2    | no     |
            | 1,1   | 3,1    | no     |

    Scenario: random item picks from the slice
        When I pick a random item from "a,b,c" with a fixed random of 0.5
        Then the random item should be "b"

    Scenario: random item of an empty slice is none
        When I pick a random item from "" with a fixed random of 0.5
        Then the random item should be "none"

    Scenario Outline: a shuffled array swaps each item, from the last down, with one the random picks
        When I shuffle "a,b,c,d" with a fixed random of <random>
        Then the shuffled array should be "<shuffled>"

        Examples:
            | random | shuffled |
            | 0      | b,c,d,a  |
            | 0.99   | a,b,c,d  |
            | 0.5    | a,d,b,c  |

    Scenario: unoccupied indices are listed in ascending order
        When I list the unoccupied indices of 4 slots with "1,3" occupied
        Then the unoccupied indices should be "0,2"

    Scenario: an index outside the slots occupies none of them
        When I list the unoccupied indices of 3 slots with "1,7" occupied
        Then the unoccupied indices should be "0,2"

    Scenario Outline: a random unoccupied index is the one a random item of the unoccupied indices would be
        When I pick a random unoccupied index of <count> slots with "<occupied>" occupied and a fixed random of <random>
        Then the random unoccupied index should be "<index>"

        Examples:
            | count | occupied | random | index |
            | 4     | 1,3      | 0      | 0     |
            | 4     | 1,3      | 0.5    | 2     |
            | 4     | 0,1      | 0      | 2     |
            | 5     |          | 0.99   | 4     |
            | 4     | 1,1,9    | 0.99   | 3     |
            | 3     | 0,1,2    | 0.5    | none  |
            | 0     |          | 0.5    | none  |

    Scenario Outline: equal runs list each stretch of equal neighbours that is long enough
        When I find the equal runs of at least <min> in "<items>"
        Then the equal runs should be "<runs>"

        Examples:
            | min | items             | runs     |
            | 3   | a,a,a,b,b,c,c,c,c | 0:3,5:4  |
            | 2   | a,a,a,b,b,c,c,c,c | 0:3,3:2,5:4 |
            | 3   | a,b,a,b           |          |
            | 1   | a,b               | 0:1,1:1  |
            | 3   |                   |          |

    Scenario: equal runs need a min length of at least 1
        Then finding equal runs of at least 0 should fail with "min length must be at least 1"

    Scenario Outline: a trailing run is the equal items at the end of a list
        Then the trailing run of "<items>" should be <length> long

        Examples:
            | items   | length |
            | a,b,b   | 2      |
            | b,a,b   | 1      |
            | a,a,a   | 3      |
            |         | 0      |

    Scenario Outline: items move from the end of one list to the end of another
        When I move <count> items from list <from> to list <to> of "a,b,c/d/"
        Then the lists should be "<lists>"

        Examples:
            | count | from | to | lists    |
            | 2     | 0    | 1  | a/d,b,c/ |
            | 1     | 1    | 2  | a,b,c//d |
            | 0     | 0    | 1  | a,b,c/d/ |
            | 2     | 0    | 0  | a,b,c/d/ |

    Scenario: more items than a list has cannot move
        Then moving 2 items from list 1 to list 0 of "a,b,c/d/" should fail with "cannot move 2 of 1 items"

    Scenario Outline: chunked items are lists of one size, the last with what is left
        When I chunk "<items>" by <size>
        Then the lists should be "<lists>"

        Examples:
            | items     | size | lists     |
            | a,b,c,d   | 2    | a,b/c,d   |
            | a,b,c,d,e | 2    | a,b/c,d/e |
            |           | 2    |           |

    Scenario: chunks have at least 1 item
        Then chunking "a,b" by 0 should fail with "size must be at least 1"

    Scenario Outline: a positional number is what its digits write in a base
        Then the digits "<digits>" should be <number> in base <base>

        Examples:
            | digits | base | number |
            | 1,0,2  | 10   | 102    |
            | 1,0,2  | 3    | 11     |
            |        | 10   | 0      |

    Scenario Outline: rectangles overlap only when they share some area
        Then the rects "<a>" and "<b>" should be "<result>"

        Examples:
            | a         | b         | result      |
            | 0,0,10,10 | 5,5,10,10 | overlapping |
            | 0,0,10,10 | 2,2,4,4   | overlapping |
            | 0,0,10,10 | 10,0,5,5  | apart       |
            | 0,0,10,10 | 0,10,5,5  | apart       |
            | 0,0,10,10 | -6,3,5,2  | apart       |
            | 0,0,10,10 | -6,3,7,2  | overlapping |
