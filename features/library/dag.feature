@typescript
Feature: DAG

    Background:
        Given the test nodes

    Scenario: The topological sort puts every node before the nodes its edges lead to
        Then the topological order should be "a, b, c, g, d, e, f"

    Scenario Outline: An edge the graph cannot take fails
        Then adding the edge from "<from>" to "<to>" should fail with '<message>'

        Examples:
            | from | to | message                              |
            | a    | b  | This edge already exists             |
            | f    | a  | Adding this edge will create a cycle |
            | c    | c  | Adding this edge will create a cycle |
            | z    | a  | No node has the id "z"               |
