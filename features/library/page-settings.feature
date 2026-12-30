@typescript
Feature: Page settings

    A game page may have a form that starts another game: numbers, one that may be none, boxes for
    yes or no, and a box for each word of a list. What the game refuses is said under the form. The
    page's address may hold the settings, so that it brings the same game back.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><body>
        <b id="game"></b>
        <form id="settings">
        <label><span>Cards</span> <input type="number" name="cards" value="5"></label>
        <label><span>Lives</span> <input type="number" name="lives" value="3"></label>
        <label><input type="checkbox" name="lives" value="none"> <span>No end</span></label>
        <label><input type="checkbox" name="sides" value="left" checked> <span>Left</span></label>
        <label><input type="checkbox" name="sides" value="right"> <span>Right</span></label>
        <label><input type="checkbox" name="isBlasting"> <span>Blast</span></label>
        <label><span>Reach</span> <input type="number" name="blast" value="2"></label>
        <p id="settings-problem"></p>
        </form>
        </body></html>
        """

    Rule: The form starts another game

        Background:
            Given the page of a card game with settings

        Scenario: Every kind of setting is read
            When I send the settings
            Then the page should show
                | element | shows                       |
                | game    | 5 cards, 3 lives, from left |
            When I tick "none" of the setting "lives"
            And I tick "left" of the setting "sides"
            And I tick "" of the setting "isBlasting"
            And I send the settings
            Then the page should show
                | element | shows                                  |
                | game    | 5 cards, no lives, from nowhere, blast 2 |
            And the page's address should end in ""

        Scenario: A row is shown, called and kept in bounds by what the others say
            Then the settings should be
                | label         | holds  | is     |
                | Cards         | 5      |        |
                | Lives         | 3      |        |
                | No end        |        |        |
                | Left          | ticked |        |
                | Right         |        |        |
                | Blast 5 cards |        |        |
                | Reach         | 2      | hidden |
            When I tick "" of the setting "isBlasting"
            And I tick "none" of the setting "lives"
            And I type "1" in the setting "cards"
            Then the settings should be
                | label         | holds  | is  |
                | Cards         | 1      |     |
                | Lives         | 3      | off |
                | No end        | ticked |     |
                | Left          | ticked |     |
                | Right         |        |     |
                | Blast 1 cards | ticked |     |
                | Reach         | 1      |     |

        Scenario: The rows stay as they are while a number is being typed
            When I tick "" of the setting "isBlasting"
            And I type "" in the setting "cards"
            Then the settings should be
                | label         | holds  | is |
                | Cards         |        |    |
                | Lives         | 3      |    |
                | No end        |        |    |
                | Left          | ticked |    |
                | Right         |        |    |
                | Blast 5 cards | ticked |    |
                | Reach         | 2      |    |

        Scenario Outline: What cannot be is said, and the game goes on
            When I type "<cards>" in the setting "cards"
            And I send the settings
            Then the settings should have the problem "<problem>"
            And the page should show
                | element | shows             |
                | game    | the game at first |
            When I type "4" in the setting "cards"
            And I send the settings
            Then the settings should have the problem ""

            Examples:
                | cards | problem                           |
                | 12    | there are only 9 cards            |
                | 2.5   | every number must be a whole number |
                |       | every number must be a whole number |

        Scenario: A key pressed in the form is the form's, and any other is the game's
            When I press the key "ArrowUp" in the setting "cards"
            Then the page should show
                | element | shows             |
                | game    | the game at first |
            When I press the key "ArrowUp"
            Then the page should show
                | element | shows   |
                | game    | went up |

    Rule: The page's address holds the settings

        Scenario: The address starts the first game
            Given the page of a card game with settings at the address "?engine=rust&cards=7&lives=none&sides=right&isBlasting=1"
            Then the page should show
                | element | shows                                    |
                | game    | 7 cards, no lives, from right, blast 2   |
            And the settings should have the problem ""

        Scenario: An address that says nothing of the settings leaves the game alone
            Given the page of a card game with settings at the address "?engine=rust"
            Then the page should show
                | element | shows             |
                | game    | the game at first |

        Scenario: What the address asks for and cannot be is said, and the form goes back
            Given the page of a card game with settings at the address "?cards=12&lives=8"
            Then the settings should have the problem "there are only 9 cards; using the defaults."
            And the page should show
                | element | shows             |
                | game    | the game at first |
            When I send the settings
            Then the page should show
                | element | shows                       |
                | game    | 5 cards, 3 lives, from left |

        Scenario: The address follows the form, and keeps what else it says
            Given the page of a card game with settings at the address "?engine=rust"
            When I tick "right" of the setting "sides"
            And I send the settings
            Then the page's address should end in "?engine=rust&cards=5&lives=3&sides=left,right&isBlasting=0&blast=2"
            When I tick "none" of the setting "lives"
            And I send the settings
            Then the page's address should end in "?engine=rust&cards=5&lives=none&sides=left,right&isBlasting=0&blast=2"
