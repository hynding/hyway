@typescript @rust
Feature: Queues

    Scenario Outline: a priority queue gives the lowest priority first, and equal ones as they came
        Then a priority queue of "<items>" should give "<order>"

        Examples:
            | items                       | order       |
            | c:3,a:1,b:2                 | a,b,c       |
            | b:1,a:1,c:0,d:1             | c,b,a,d     |
            | g:7,f:6,e:5,d:4,c:3,b:2,a:1 | a,b,c,d,e,f,g |
            | b:0,a:-0.5                  | a,b         |
            |                             |             |

    Scenario: a priority that is not a number fails
        Then a priority queue should refuse an item with "priority must be a number"
