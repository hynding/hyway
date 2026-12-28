@typescript @rust
Feature: Queue sort solving
    The solver searches depth first for pours that sort the queues: onto matching items before
    into an empty queue, and never a whole one-kind queue into an empty one. Its answer is the
    same in every language, though not always the shortest.

    Scenario: the solver sorts two pairs of kinds
        Given the queues "1,2,1,1/2,1,2,2/4,4,3,3/4,3,4,3/.,.,.,./.,.,.,."
        When I follow the solution
        Then the status should be "solved"

    Scenario: the solver finds the same pours in every language
        Given the queues "1,2,1,1/2,1,2,2/4,4,3,3/4,3,4,3/.,.,.,./.,.,.,."
        Then the solution should be
            | from | to | count |
            | 1    | 5  | 2     |
            | 2    | 1  | 2     |
            | 2    | 5  | 1     |
            | 1    | 2  | 3     |
            | 1    | 5  | 1     |
            | 3    | 1  | 2     |
            | 4    | 1  | 1     |
            | 4    | 3  | 1     |
            | 4    | 1  | 1     |
            | 3    | 4  | 3     |

    Scenario: the solver sorts twelve kinds
        Given the queues "1,2,3,4/5,6,7,6/5,6,8,1/9,9,4,10/5,4,4,8/11,11,2,7/11,10,12,12/7,3,2,8/1,3,6,8/9,9,5,10/11,1,7,2/12,10,12,3/.,.,.,./.,.,.,."
        Then the solution should have 41 pours
        When I follow the solution
        Then the status should be "solved"

    Scenario: a solved game needs no pours
        Given the queues "1,1/2,2/.,."
        Then the solution should have 0 pours

    Scenario Outline: some queues have no solution
        Given the queues "<queues>"
        Then there should be no solution

        Examples:
            | queues      | why                                 |
            | 1,2/2,1/1,2 | no pour is possible                 |
            | 1,2/.,./.,. | one of each kind can never fill one |
