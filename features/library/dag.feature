@typescript
Feature: DAG

    Scenario: adding an edge the graph already has fails
        Given the test nodes
        Then adding the edge from "a" to "b" again should fail with "Adding this edge will create a cycle"
