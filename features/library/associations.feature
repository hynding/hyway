@typescript @rust
Feature: Associations
    Baskets are parted by semicolons, and their items by commas.

    Background:
        Given the baskets "bread,milk;bread,butter;bread,milk,butter;milk"

    Scenario Outline: frequent item sets are in enough of the baskets
        Then the frequent item sets with a support of <support> should be "<item sets>"

        Examples:
            | support | item sets                                                                                                                |
            | 0.75    | bread 0.75; milk 0.75                                                                                                    |
            | 0.5     | bread 0.75; milk 0.75; butter 0.5; bread,milk 0.5; bread,butter 0.5                                                      |
            | 0.25    | bread 0.75; milk 0.75; butter 0.5; bread,milk 0.5; bread,butter 0.5; milk,butter 0.25; bread,milk,butter 0.25             |
            | 1       |                                                                                                                          |

    Scenario: an item counts once in a basket
        Given the baskets "tea,tea;milk"
        Then the frequent item sets with a support of 0.5 should be "tea 0.5; milk 0.5"

    Scenario: association rules tell which items go with which
        Given the options
            | min support    | 0.5 |
            | min confidence | 0.6 |
        When I find the association rules
        Then the association rules should be
            | given  | implied | support | confidence | lift     |
            | bread  | milk    | 0.5     | 0.666667   | 0.888889 |
            | milk   | bread   | 0.5     | 0.666667   | 0.888889 |
            | bread  | butter  | 0.5     | 0.666667   | 1.333333 |
            | butter | bread   | 0.5     | 1          | 1.333333 |

    Scenario: a rule can have several items on either side
        Given the options
            | min support    | 0.25 |
            | min confidence | 1    |
        When I find the association rules
        Then the association rules should be
            | given       | implied | support | confidence | lift     |
            | butter      | bread   | 0.5     | 1          | 1.333333 |
            | milk,butter | bread   | 0.25    | 1          | 1.333333 |

    Scenario: no baskets have no rules
        Given the baskets ""
        Then the frequent item sets with a support of 0.5 should be ""

    Scenario Outline: unusable options fail
        Given the options
            | <option> | <value> |
        Then finding the association rules should fail with "<message>"

        Examples:
            | option         | value | message                                  |
            | min support    | 0     | min support must be above 0              |
            | min support    | 2     | min support must be between 0 and 1      |
            | min confidence | 2     | min confidence must be between 0 and 1   |
