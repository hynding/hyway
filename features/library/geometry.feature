@typescript
Feature: Geometry

    Scenario Outline: A coordinate takes numbers, a tuple or an object, filling missing parts
        When I make a coordinate from <input>
        Then the coordinate should be <x>, <y>, <z>

        Examples:
            | input              | x | y | z |
            | nothing            | 0 | 0 | 0 |
            | [1, 2, 3]          | 1 | 2 | 3 |
            | [4]                | 4 | 0 | 0 |
            | {"y": 5}           | 0 | 5 | 0 |
            | {"x": 1, "z": 9}   | 1 | 0 | 9 |
