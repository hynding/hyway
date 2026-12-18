@typescript @rust
Feature: Queue sort solver
    The solver searches depth first for pours that sort the queues: onto matching items before
    into an empty queue, and never a whole one-kind queue into an empty one. Its answer is the
    same in every language, though not always the shortest.

    Scenario: the solver sorts two pairs of kinds
        Given the queues "A,B,A,A/B,A,B,B/D,D,C,C/D,C,D,C/.,.,.,./.,.,.,."
        When I ask for a solution
        Then the solution should be "1>5,2>1,2>5,1>2,1>5,3>1,4>1,4>3,4>1,3>4"
        And following the solution should solve the game

    Scenario: the solver sorts twelve kinds
        Given the queues "A,B,C,D/E,F,G,F/E,F,H,A/I,I,D,J/E,D,D,H/K,K,B,G/K,J,L,L/G,C,B,H/A,C,F,H/I,I,E,J/K,A,G,B/L,J,L,C/.,.,.,./.,.,.,."
        When I ask for a solution
        Then following the solution should solve the game
        And the solution should have 41 pours

    Scenario: a solved game needs no pours
        Given the queues "A,A/B,B/.,."
        When I ask for a solution
        Then the solution should be ""

    Scenario Outline: some queues have no solution
        Given the queues "<queues>"
        When I ask for a solution
        Then there should be no solution

        Examples:
            | queues      | why                                 |
            | A,B/B,A/A,B | no pour is possible                 |
            | A,B/.,./.,. | one of each kind can never fill one |
