@typescript @rust
Feature: Clauses
    A clause is a list of statements of which at least one holds. Clauses are parted by semicolons. A
    statement is a number from 1, and its opposite is the same number below 0.

    Rule: satisfiability tells whether clauses can hold together

        Scenario Outline: what is sure comes first, then guesses, which may turn
            When I find out whether "<clauses>" can hold
            Then the assignment should be "<assignment>"
            And the steps should be "<steps>"

            Examples:
                | clauses                      | assignment        | steps                                     |
                | 1;-1,2                       | true,true         | only 1, only 2                            |
                | 1,2;1,-2                     | true,false        | pure 1                                    |
                | -3                           | false,false,false | only -3                                   |
                | 1;-1                         | none              | only 1                                    |
                | 1,2;-1,2;1,-2                | true,true         | guess 1, only 2                           |
                | 1,2;-1,2;1,-2;-1,-2          | none              | guess 1, only 2, turn -1, only 2          |
                | 1,2,3;1,-2;1,2,-3;-1,4;-1,-4 | none              | guess 1, only 4, turn -1, only -2, only 3 |
                |                              |                   |                                           |

        Scenario: a clause that says one thing twice says it once
            When I find out whether "2,2" can hold
            Then the assignment should be "false,true"

        Scenario: 0 has no opposite
            Then finding out whether "1,0" can hold should fail with "statements must be whole numbers other than 0"
            And refuting "1,0" should fail with "statements must be whole numbers other than 0"

    Rule: a refutation proves that clauses cannot hold together

        A step is a clause, and where the two clauses it follows from are: the given ones come first, then
        the steps.

        Scenario Outline: each step follows from two clauses, and the last one says nothing can hold
            Then the refutation of "<clauses>" should be "<steps>"

            Examples:
                | clauses             | steps                                                                  |
                | 1;-1                | [] from 0 and 1                                                        |
                | -1,2;1;-2           | [2] from 1 and 0, [] from 2 and 3                                      |
                | 1,2;-1,2;1,-2;-1,-2 | [2] from 0 and 1, [1] from 4 and 2, [-1] from 4 and 3, [] from 5 and 6 |
                | 1,2;-1,2            | none                                                                   |
                | 1,-1;2              | none                                                                   |
                |                     | none                                                                   |

        Scenario: only the steps that matter are told
            Then the refutation of "5,6;-5,7;1,2;-1;-2" should be "[2] from 3 and 2, [] from 4 and 5"

    Rule: an empty clause never holds

        Scenario: no statement is left to make it true
            Given a clause without statements
            Then the clauses should not hold together, without a step to show it
