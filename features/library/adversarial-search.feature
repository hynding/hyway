@typescript @rust
Feature: Adversarial search

    The best move in a game of two players. A game tree is written as lists in lists: a list holds
    what each move leads to, and a number is the score of a game that is over. The maximizing player
    moves first and the two take turns; a game that goes on scores 0. Moves are numbered from 0.

    Rule: both exact searches choose the same move

        Scenario Outline: <why>
            Given the game tree "<tree>"
            When I look <depth> moves ahead by "minimax"
            Then the chosen move should be "<move>" with a score of <score>
            And the search should have looked at <all> states
            When I look <depth> moves ahead by "alpha beta"
            Then the chosen move should be "<move>" with a score of <score>
            And the search should have looked at <fewer> states

            Examples:
                | tree                         | depth | move | score | all | fewer | why                                                      |
                | [[3,12,8],[2,4,6],[14,5,2]]  | 2     | 0    | 3     | 13  | 11    | the other player answers with what is worst              |
                | [[2,4,6],[14,5,4],[12,8,3]]  | 2     | 1    | 4     | 13  | 13    | pruning depends on the order of the moves                |
                | [[5],[5],[4]]                | 2     | 0    | 5     | 7   | 7     | the first of equally good moves wins                     |
                | [[3,12,8],[2,4,6],[14,5,2]]  | 1     | 0    | 0     | 4   | 4     | a game not over at the last move is scored as it stands  |
                | [1,2]                        | 0     | none | 0     | 1   | 1     | looking no moves ahead chooses none                      |
                | []                           | 3     | none | 0     | 1   | 1     | a game without moves chooses none                        |
                | [[[1,9],[2,3]],[[0],[7,8]]]  | 3     | 0    | 3     | 14  | 11    | the maximizing player moves again after the answer       |

    Rule: a Monte Carlo search plays games out and trusts the move it tried most

        Scenario: every move is tried once before the better ones are tried again
            Given the game tree "[[1,1],[-1,-1],[0,0]]"
            And the options
                | playout count | 4 |
            And the random numbers "0.5"
            When I choose a move by Monte Carlo search
            Then the chosen move should be "0" with a score of 1
            And the search should have looked at 4 states

        Scenario: the answer that is worst for the player counts
            Given the game tree "[[1,-1],[0.2,0.1]]"
            And the options
                | playout count | 200 |
            And a seeded random with seed 5
            When I choose a move by Monte Carlo search
            Then the chosen move should be "1"

        Scenario: a game played out stops at the most moves
            Given the game tree "[[[[1]]]]"
            And the options
                | playout count     | 1 |
                | max playout moves | 1 |
            And the random numbers "0"
            When I choose a move by Monte Carlo search
            Then the chosen move should be "0" with a score of 0

        Scenario: a game without moves chooses none
            Given the game tree "[]"
            And the random numbers "0"
            When I choose a move by Monte Carlo search
            Then the chosen move should be "none" with a score of 0
            And the search should have looked at 1 states

        Scenario Outline: a search needs games to play out
            Given the game tree "[1]"
            And the random numbers "0"
            And the options
                | <option> | 0 |
            Then choosing a move by Monte Carlo search should fail with "<option> must be a whole number of at least 1"

            Examples:
                | option            |
                | playout count     |
                | max playout moves |
