@typescript @rust
Feature: Planning
    Actions are numbered from 0, in the order of their table. The actions of one step are parted by commas,
    and steps by semicolons.

    Background:
        Given the actions
            | conditions          | additions | removals            |
            | garbage,clean hands | tidy      | garbage,quiet       |
            | clean hands         | dinner    |                     |
            | quiet               | present   |                     |
            | garbage             | tidy      | garbage,clean hands |

    Scenario: what gets in no other's way is done together
        Then the plan from "garbage,clean hands,quiet" to "dinner,present" should be "1,2"

    Scenario: what gets in another's way waits
        Then the plan from "garbage,clean hands,quiet" to "dinner,present,tidy" should be "1,2;0"

    Scenario: what already holds needs no step
        Then the plan from "garbage,quiet" to "quiet" should be ""

    Scenario Outline: some goals are out of reach
        Then the plan from "<start>" to "<goal>" should be "none"

        Examples:
            | start               | goal         |
            | garbage,quiet       | dinner       |
            | garbage,clean hands | rest         |
            | garbage,clean hands | garbage,tidy |

    Scenario: facts can rule each other out in threes, which takes longer to find
        Given the actions
            | conditions | additions | removals |
            | key        | a         | key      |
            | key        | b         | key      |
            | spare      | a         | spare    |
            | spare      | b         | spare    |
            | key        | c         | key      |
            | spare      | c         | spare    |
        Then the plan from "key,spare" to "a,b" should be "0,3"
        And the plan from "key,spare" to "a,b,c" should be "none"

    Scenario: a longer plan keeps what it needs for later
        Given the actions
            | conditions    | additions | removals |
            | at home       | at shop   | at home  |
            | at shop       | at home   | at shop  |
            | at shop,money | bread     | money    |
            | at home,bread | toast     | bread    |
        Then the plan from "at home,money" to "toast,at home" should be "0;2;1;3"

    Scenario: what an action both removes and adds holds after it
        Given the actions
            | conditions | additions | removals |
            | lit        | lit,warm  | lit      |
        Then the plan from "lit" to "lit,warm" should be "0"
