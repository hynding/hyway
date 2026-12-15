@typescript
Feature: Animation
    Frame timing for sprite animations and fixed-timestep game loops.

    Scenario Outline: a looping animation repeats its frames
        Given the animation frames "4,5,6" at 3 ticks per frame, looping
        Then the animation frame at tick <ticks> should be <frame>

        Examples:
            | ticks | frame |
            | 0     | 4     |
            | 2     | 4     |
            | 3     | 5     |
            | 8     | 6     |
            | 9     | 4     |

    Scenario Outline: a one-shot animation holds its last frame
        Given the animation frames "4,5,6" at 3 ticks per frame, once
        Then the animation frame at tick <ticks> should be <frame>

        Examples:
            | ticks | frame |
            | 0     | 4     |
            | 8     | 6     |
            | 90    | 6     |

    Scenario: an animation needs frames
        Given the animation frames "" at 3 ticks per frame, looping
        Then the animation frame should fail with "animation needs at least one frame"

    Scenario Outline: fixed steps carry leftover time to the next frame
        When I take fixed steps of <step> ms with <carried> ms carried, <elapsed> ms elapsed and at most <max> steps
        Then there should be <steps> fixed steps with <left> ms carried

        Examples:
            | step | carried | elapsed | max | steps | left |
            | 10   | 0       | 25      | 5   | 2     | 5    |
            | 10   | 5       | 5       | 5   | 1     | 0    |
            | 10   | 0       | 9       | 5   | 0     | 9    |
            | 10   | 0       | 1000    | 5   | 5     | 0    |
