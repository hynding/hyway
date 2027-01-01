@typescript @rust
Feature: Chaining
    The rules are numbered from 0, in the order of their table. A proof is written as a fact, and behind it in
    brackets the rule that gives it and a proof of each of its conditions.

    Background:
        Given the facts "croaks,eats flies"
        And the rules
            | conditions        | conclusion |
            | frog              | green      |
            | croaks,eats flies | frog       |
            | chirps,sings      | canary     |
            | green,frog        | hides well |

    Rule: forward chaining finds everything that follows

        Scenario: one thing leads to another
            Then forward chaining should give "frog by 1, green by 0, hides well by 3"

        Scenario: a rule needs all of its conditions
            Given the facts "chirps"
            Then forward chaining should give ""

        Scenario: a rule without conditions always gives its conclusion
            Given the facts ""
            And the rules
                | conditions | conclusion |
                | day        | light      |
                |            | day        |
            Then forward chaining should give "day by 1, light by 0"

        Scenario: a fact is given once, and a condition that is named twice counts once
            Given the facts "rain,snow"
            And the rules
                | conditions | conclusion |
                | rain,rain  | wet        |
                | snow       | wet        |
                | wet        | rain       |
            Then forward chaining should give "wet by 0"

    Rule: backward chaining proves one thing

        Scenario Outline: a proof goes back to what is known
            Then the proof of "<goal>" should be "<proof>"

            Examples:
                | goal       | proof                                                                                 |
                | croaks     | croaks                                                                                |
                | green      | green (0: frog (1: croaks, eats flies))                                               |
                | hides well | hides well (3: green (0: frog (1: croaks, eats flies)), frog (1: croaks, eats flies)) |
                | canary     | none                                                                                  |
                | purple     | none                                                                                  |

        Scenario: the first rule that works is taken
            Given the facts "b"
            And the rules
                | conditions | conclusion |
                | a          | goal       |
                | b          | goal       |
                |            | goal       |
            Then the proof of "goal" should be "goal (1: b)"

        Scenario: rules that go round in a circle prove nothing
            Given the facts ""
            And the rules
                | conditions | conclusion |
                | a          | b          |
                | b          | a          |
            Then the proof of "a" should be "none"

        Scenario: what failed in a circle can hold outside it
            Given the facts "c"
            And the rules
                | conditions | conclusion |
                | b,never    | a          |
                | c          | a          |
                | a          | b          |
                | a,b        | goal       |
            Then the proof of "goal" should be "goal (3: a (1: c), b (2: a (1: c)))"
