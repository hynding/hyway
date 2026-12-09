Feature: Game primitives

    @Rust
    Scenario: merging a line packs and merges each pair once
        Given the game line "2,2,2,2"
        When I merge the game line
        Then the merged game line should be "4,4"

    @Rust
    Scenario: merging skips empty slots and merges leading pairs first
        Given the game line "2,,2,2"
        When I merge the game line
        Then the merged game line should be "4,2"

    @Rust
    Scenario: seeded random is deterministic
        Given two seeded randoms with seed 42
        Then they should produce the same sequence in [0, 1)

    @Rust
    Scenario: direction queue rejects repeats and reversals
        Given the current direction is "right"
        When I queue the directions "left,up,up,left" with a limit of 2
        Then the direction queue should be "up,left"

    @Rust
    Scenario: wrapped points and ramped numbers
        Then the point -1,5 wrapped in a 4x4 grid should be 3,1
        And ramping 140 to 60 by -4 over 100 steps should give 60
