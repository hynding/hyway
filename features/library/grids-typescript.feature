@typescript
Feature: Grids in TypeScript

    Rust compares grid points with `==`; JavaScript compares objects by identity,
    so TypeScript has a predicate for it.

    Scenario Outline: grid points are the same when both coordinates match
        Then the points <first> and <second> should be <result>

        Examples:
            | first | second | result    |
            | 2,3   | 2,3    | the same  |
            | 2,3   | 3,3    | different |
            | 2,3   | 2,4    | different |
            | 2,3   | 3,2    | different |
