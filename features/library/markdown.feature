@typescript @rust
Feature: Markdown
    Reading a Markdown document as its blocks, and writing blocks back as text. Only the
    structure the hyway language builds on is read: front matter, headings, paragraphs and
    code blocks. Lists, quotes and tables stay as the text of the paragraph they are in.

    Rule: Reading gives the blocks in order

        Scenario: headings, paragraphs and indented code
            When I parse the markdown:
                """
                # Snake movement

                The snake moves one cell per tick,
                head first.

                ## start (#)

                    Then when status is "ready"
                        set status to "playing"
                """
            Then the markdown blocks should be:
                | kind      | line | detail   | text                                                       |
                | heading   | 1    | level 1  | Snake movement                                             |
                | paragraph | 3    |          | The snake moves one cell per tick,\nhead first.            |
                | heading   | 6    | level 2  | start (#)                                                  |
                | code      | 8    | indented | Then when status is "ready"\n    set status to "playing"   |
            And there should be no front matter

        Scenario: front matter is kept apart from the blocks
            When I parse the markdown:
                """
                ---
                hyway: 1
                kind: topic
                ---

                # Snake
                """
            Then the front matter should be:
                """
                hyway: 1
                kind: topic
                """
            And the markdown blocks should be:
                | kind    | line | detail  | text  |
                | heading | 6    | level 1 | Snake |

        Scenario: front matter that never closes is a paragraph
            When I parse the markdown:
                """
                ---
                hyway: 1
                """
            Then there should be no front matter
            And the markdown blocks should be:
                | kind      | line | detail | text          |
                | paragraph | 1    |        | ---\nhyway: 1 |

        Scenario: an indented block runs across its blank lines
            When I parse the markdown:
                """
                    Scenario: one
                        Then a

                    Scenario: two
                        Then b

                After.
                """
            Then the markdown blocks should be:
                | kind      | line | detail   | text                                                |
                | code      | 1    | indented | Scenario: one\n    Then a\n\nScenario: two\n    Then b |
                | paragraph | 7    |          | After.                                              |

        Scenario: an indented line inside a paragraph stays in the paragraph
            When I parse the markdown:
                """
                - a list item
                    that goes on
                """
            Then the markdown blocks should be:
                | kind      | line | detail | text                             |
                | paragraph | 1    |        | - a list item\n    that goes on  |

        Scenario: fenced code keeps its fence and language
            When I parse the markdown:
                """
                Before.
                ```yaml
                a: 1

                b: 2
                ```
                ~~~~
                # not a heading
                ~~~~
                """
            Then the markdown blocks should be:
                | kind      | line | detail            | text             |
                | paragraph | 1    |                   | Before.          |
                | code      | 2    | fenced ``` yaml   | a: 1\n\nb: 2     |
                | code      | 7    | fenced ~~~~       | # not a heading  |

        Scenario: a fence that never closes runs to the end
            When I parse the markdown:
                """
                ```
                a
                ``
                """
            Then the markdown blocks should be:
                | kind | line | detail     | text  |
                | code | 1    | fenced ``` | a\n`` |

        Scenario: a heading needs one to six hashes and a space
            When I parse the markdown:
                """
                ###### six
                ####### seven
                #none
                ## after a paragraph
                """
            Then the markdown blocks should be:
                | kind      | line | detail  | text                 |
                | heading   | 1    | level 6 | six                  |
                | paragraph | 2    |         | ####### seven\n#none |
                | heading   | 4    | level 2 | after a paragraph    |

        Scenario: windows line endings read the same
            When I parse the markdown with windows line endings:
                """
                # Title

                Text.
                """
            Then the markdown blocks should be:
                | kind      | line | detail  | text  |
                | heading   | 1    | level 1 | Title |
                | paragraph | 3    |         | Text. |

        Scenario: an empty document has no blocks
            When I parse the markdown:
                """
                """
            Then the markdown should have no blocks

    Rule: Writing gives one blank line between blocks

        Scenario: blocks are written back in one layout
            When I write the markdown:
                """
                ---
                hyway: 1
                ---
                # Title
                Prose.


                    Then give 1

                    And stop
                ```yaml
                a: 1
                ```
                ```
                ```
                """
            Then the markdown text should be:
                """
                ---
                hyway: 1
                ---

                # Title

                Prose.

                    Then give 1

                    And stop

                ```yaml
                a: 1
                ```

                ```
                ```
                """

        Scenario: an empty document is written as nothing
            When I write the markdown:
                """
                """
            Then the markdown text should be empty

        Scenario: the hyway files in the repository are already in that layout
            Then every ".hyway" file under "languages/hyway" should be written back unchanged
            And every ".hyway" file under "games/snake/hyway" should be written back unchanged
            And every ".hyway" file under "games/ice-slide/hyway" should be written back unchanged
