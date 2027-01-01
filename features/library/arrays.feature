@typescript
Feature: Arrays

    Scenario Outline: a required item is the item at an index inside the array
        When I get the required item at <index> of "a,b,c"
        Then the required item should be "<item>"

        Examples:
            | index | item |
            | 0     | a    |
            | 2     | c    |

    Scenario Outline: a required item at an index outside the array fails
        Then getting the required item at <index> of "a,b,c" should fail with "<message>"

        Examples:
            | index | message                                   |
            | 3     | index 3 is outside an array of 3 items    |
            | -1    | index -1 is outside an array of 3 items   |
            | 1.5   | index 1.5 is outside an array of 3 items  |

    Scenario Outline: required items are the items of a record inside the array
        Given the items "a,b,c,d"
        When I get <count> required items from <start>
        Then the required items should be "<items>"

        Examples:
            | start | count | items |
            | 0     | 2     | a,b   |
            | 2     | 2     | c,d   |
            | 1     | 0     |       |

    Scenario Outline: required items outside the array fail
        Given the items "a,b,c,d"
        Then getting <count> required items from <start> should fail with "<message>"

        Examples:
            | start | count | message                                            |
            | 3     | 2     | 2 items from index 3 are outside an array of 4 items |
            | -1    | 2     | 2 items from index -1 are outside an array of 4 items |
            | 0.5   | 2     | 2 items from index 0.5 are outside an array of 4 items |
            | 0     | 1.5   | 1.5 items from index 0 are outside an array of 4 items |
            | 0     | -1    | -1 items from index 0 are outside an array of 4 items |

    Scenario Outline: prepended items are an item and the start of an array
        Given the items "a,b,c"
        When I prepend "x" to the first <length> items
        Then the prepended items should be "<items>"
        And the items should still be "a,b,c"

        Examples:
            | length | items   |
            | 3      | x,a,b,c |
            | 2      | x,a,b   |
            | 0      | x       |

    Scenario Outline: prepending to more items than there are fails
        Given the items "a,b,c"
        Then prepending "x" to the first <length> items should fail with "<message>"

        Examples:
            | length | message                   |
            | 4      | cannot take 4 of 3 items  |
            | -1     | cannot take -1 of 3 items |
            | 1.5    | cannot take 1.5 of 3 items |

    Scenario Outline: counted items are made from the whole numbers below a count
        When I make a counted item of twice each whole number below <count>
        Then the counted items should be "<items>"

        Examples:
            | count | items |
            | 3     | 0,2,4 |
            | 1     | 0     |
            | 0     |       |

    Scenario: adjacent mathends
        Given the following array
            | 0 | 2 | 0 | 2 |
        And the adjacent mathend empty value is 0
        And I wish to operate on the sums of 2 adjacent mathend values
        When I request the adjacent mathends to the right
        Then I should get the following array
            | 0 | 0 | 0 | 4 |

    Scenario Outline: adjacent mathends by default slide to the start and double each pair
        When I request the default adjacent mathends of "<values>"
        Then the mathends should be "<result>"

        Examples:
            | values  | result  |
            | 2,2,2,2 | 4,4,0,0 |
            | 0,2,0,2 | 4,0,0,0 |
            | 2,4,0,4 | 2,8,0,0 |
            | 2,2,2,0 | 4,2,0,0 |

    Scenario Outline: a random index picks from every item, or from the items equal to a value
        When I pick a random index <of> "<items>" with a fixed random of <random>
        Then the random index should be "<index>"

        Examples:
            | of         | items   | random | index |
            | of         | a,b,c   | 0.5    | 1     |
            | of         | a,b,c   | 0.99   | 2     |
            | of         |         | 0.5    | none  |
            | of "b" in  | b,a,b,c | 0.5    | 2     |
            | of "b" in  | b,a,b,c | 0      | 0     |
            | of "d" in  | b,a,b,c | 0.5    | none  |

    Scenario Outline: flattening an array goes as deep as the depth, or all the way when it is negative
        When I flatten '<array>' to depth <depth>
        Then the array should be '<result>'

        Examples:
            | array           | depth | result          |
            | [1,[2,[3,[4]]]] | 0     | [1,2,[3,[4]]]   |
            | [1,[2,[3,[4]]]] | 1     | [1,2,3,[4]]     |
            | [1,[2,[3,[4]]]] | -1    | [1,2,3,4]       |

    Scenario Outline: splitting text makes pieces of at most the given length
        When I split the text "<text>" into pieces of <length>
        Then the array should be '<result>'

        Examples:
            | text  | length | result             |
            | abc   | 1      | ["a","b","c"]      |
            | abcde | 2      | ["ab","cd","e"]    |

    # Scenario: reducing unique grouped sets A
    #     Given the following set of arrays
    #         | ["B", "G"] | ["A", "B"] | ["B", "C"] | ["A", "D"] | ["A", "B", "C"] | ["E", "F"] | ["A", "B", "C", "D", "E", "F", "G", "H"] | ["E", "F"] |
    #         # |   | B |   |   |   |   | G |   |
    #         # | A | B |   |   |   |   |   |   |
    #         # |   | B | C |   |   |   |   |   |
    #         # | A |   |   | D |   |   |   |   |
    #         # | A | B | C |   |   |   |   |   |
    #         # |   |   |   |   | E | F |   |   |
    #         # | A | B | C | D | E | F | G | H |
    #         # |   |   |   |   | E | F |   |   |
    #     When I request the indices of the unique grouped sets
    #     Then I should get the following set of arrays
    #         | ["G"] | ["A", "B"] | ["B", "C"] | ["D"] | ["A", "B", "C"] | ["E", "F"] | ["H"] | ["E", "F"] |

    # Scenario: reducing unique grouped sets B
    #     Given the following set of arrays
    #         | ["B", "G"] | ["A", "B"] | ["A", "B", "C"] | ["A", "D"] | ["A", "B", "C"] | ["E", "F"] | ["A", "B", "C", "D", "E", "F", "G", "H"] | ["E", "F"] |
    #     When I request the indices of the unique grouped sets
    #     Then I should get the following set of arrays
    #         | ["G"] | ["A", "B"] | ["A", "B", "C"] | ["D"] | ["A", "B", "C"] | ["E", "F"] | ["H"] | ["E", "F"] |

    # Scenario: reducing unique grouped sets C
    #     Given the following set of arrays
    #         | [1,2,3] | [1,2,3] | [9] | [3,4,6,7] | [2,5,7] | [2,3,5,6,7] | [8] | [1,3,7] | [1,3,7] |
    #     When I request the indices of the unique grouped sets
    #     Then I should get the following set of arrays
    #         | [1,2,3] | [1,2,3] | [9] | [3,4,6,7] | [2,5,7] | [2,3,5,6,7] | [8] | [1,3,7] | [1,3,7] |

    # Scenario: reducing unique grouped sets D
    #     Given the following set of arrays
    #         | [2, 3, 8] | [2, 3, 8] | [1] | [3, 6, 9] | [2, 5, 8, 9] | [2, 3, 5, 6, 8] | [7] | [2, 3] | [2, 3, 4] |
    #     When I request the indices of the unique grouped sets
    #     Then I should get the following set of arrays
    #         | [2, 3, 8] | [2, 3, 8] | [1] | [6, 9] | [5, 9] | [5, 6] | [7] | [2, 3] | [4] |

    Scenario Outline: sampling needs a whole count of at least 0
        Then taking a bootstrap sample of <count> from "a,b" should fail with "count must be a whole number of at least 0"
        And taking a random subset of <count> from "a,b" should fail with "count must be between 0 and the number of items"

        Examples:
            | count |
            | -1    |
            | 1.5   |

    @rust
    Rule: random picks and counts match in every language
        Each scenario lists the random numbers the picks draw, in order, so both languages pick the same items.

        Scenario Outline: a bootstrap sample picks with replacement, one random number per pick
            Given the random numbers "<randoms>"
            When I take a bootstrap sample of <count> from "<items>"
            Then the picked items should be "<picked>"

            Examples:
                | randoms     | count | items | picked  |
                | 0.9,0.1,0.5 | 3     | a,b,c | c,a,b   |
                | 0.5         | 4     | a,b   | b,b,b,b |
                | 0.5         | 0     |       |         |

        Scenario Outline: a random subset picks without replacement, in the order picked
            Given the random numbers "<randoms>"
            When I take a random subset of <count> from "<items>"
            Then the picked items should be "<picked>"

            Examples:
                | randoms | count | items   | picked  |
                | 0.5,0   | 2     | a,b,c,d | c,b     |
                | 0.99    | 4     | a,b,c,d | d,a,b,c |
                | 0       | 0     | a,b     |         |

        Scenario: a bootstrap sample of no items fails
            Then taking a bootstrap sample of 2 from "" should fail with "items must not be empty"

        Scenario: a random subset larger than the items fails
            Then taking a random subset of 3 from "a,b" should fail with "count must be between 0 and the number of items"

        Scenario Outline: the highest index is that of the first highest value
            Then the highest index of "<values>" should be "<index>"

            Examples:
                | values | index |
                | 1,3,2  | 1     |
                | -2,-2  | 0     |
                |        | none  |

        Scenario Outline: the most frequent index is the first appearance of the commonest item
            Then the most frequent index of "<items>" should be "<index>"

            Examples:
                | items     | index |
                | a,b,b,a,c | 0     |
                | a,b,c,c   | 2     |
                | a         | 0     |
                |           | none  |

