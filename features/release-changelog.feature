@release
Feature: Release changelog
    Each release adds a section to its package's changelog, written from the commit messages in it,
    so no pull request edits the changelog by hand.

    Scenario: commits are grouped by what they change for a reader
        Given the commit
            """
            fix(web): keep the focus on a pressed button

            Only the subject is listed.

            Co-Authored-By: Someone <someone@example.com>
            """
        And the commit
            """
            feat: add seeded shuffle
            """
        And the commit
            """
            perf: draw pictures from copies
            """
        And the commit
            """
            refactor: split merge helpers
            """
        And the commit
            """
            Tidy grid helpers
            """
        And the commit
            """
            Grids: tidy helpers
            """
        When the changelog section of "1.2.0" on "2026-12-31" is written
        Then the changelog section should be
            """
            ## 1.2.0 (2026-12-31)

            ### Added

            - add seeded shuffle

            ### Fixed

            - **web:** keep the focus on a pressed button

            ### Faster

            - draw pictures from copies

            ### Changed

            - split merge helpers
            - Tidy grid helpers
            - Grids: tidy helpers
            """

    Scenario: breaking changes come first, with what their footers say
        Given the commit
            """
            feat: add seeded shuffle
            """
        And the commit
            """
            feat!: rename getRamp to getRamped
            """
        And the commit
            """
            fix(core): tidy direction parsing

            BREAKING CHANGE: Direction.parse throws
            on unknown input
            Co-Authored-By: Someone <someone@example.com>
            """
        And the commit
            """
            feat!: clear the old names

            BREAKING CHANGE:
            - qs returns Element | null, never
              undefined.
            - print is removed.

            Also fixed: a bug.
            """
        When the changelog section of "1.3.0" on "2026-12-31" is written
        Then the changelog section should be
            """
            ## 1.3.0 (2026-12-31)

            ### Breaking changes

            - rename getRamp to getRamped
            - **core:** tidy direction parsing: Direction.parse throws on unknown input
            - clear the old names:
              - qs returns Element | null, never
                undefined.
              - print is removed.

            ### Added

            - add seeded shuffle
            """

    Scenario: commits that ask for no release are left out
        Given the commit
            """
            docs: explain the RNG
            """
        And the commit
            """
            chore(release): hyway 1.1.0 [skip ci]
            """
        When the changelog section of "1.2.0" on "2026-12-31" is written
        Then the changelog section should be
            """
            ## 1.2.0 (2026-12-31)

            No changes to the code.
            """

    Scenario: marks that Markdown would swallow are escaped outside code
        Given the commit
            """
            feat: read <name> and * in `## <name> (*)`
            """
        When the changelog section of "1.2.0" on "2026-12-31" is written
        Then the changelog section should be
            """
            ## 1.2.0 (2026-12-31)

            ### Added

            - read \<name> and \* in `## <name> (*)`
            """

    Scenario: a new section goes above the newest one
        Given the changelog
            """
            # Changelog

            What changed.

            ## 1.2.0 (2026-12-30)

            Written by hand.
            """
        When this section is added to it
            """
            ## 1.20.0 (2026-12-31)

            - more
            """
        Then the changelog should be
            """
            # Changelog

            What changed.

            ## 1.20.0 (2026-12-31)

            - more

            ## 1.2.0 (2026-12-30)

            Written by hand.
            """

    Scenario: the first section goes below the introduction
        Given the changelog
            """
            # Changelog
            """
        When this section is added to it
            """
            ## 1.0.0 (2026-12-31)

            - first
            """
        Then the changelog should be
            """
            # Changelog

            ## 1.0.0 (2026-12-31)

            - first
            """

    Scenario: a version that already has a section keeps it
        Given the changelog
            """
            # Changelog

            ## 1.2.0

            Written by hand.
            """
        When this section is added to it
            """
            ## 1.2.0 (2026-12-31)

            - more
            """
        Then the changelog should be
            """
            # Changelog

            ## 1.2.0

            Written by hand.
            """
