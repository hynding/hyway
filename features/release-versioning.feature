@release
Feature: Release versioning
    Every push to master releases each package that changed since its last release tag.
    The commit messages since that tag pick the semver bump.

    Scenario Outline: one commit message picks a bump level
        When the bump level of the commit message "<message>" is read
        Then the bump level should be "<level>"

        Examples:
            | message                              | level   |
            | Add grid helpers                     | patch   |
            | fix: clamp ramped numbers            | patch   |
            | perf(grid): skip empty rows          | patch   |
            | refactor: split merge helpers        | patch   |
            | feat: add seeded shuffle             | minor   |
            | feat(core): add seeded shuffle       | minor   |
            | feat!: rename getRamp to getRamped   | major   |
            | fix(core)!: drop the default seed    | major   |
            | docs: explain the RNG                | none    |
            | test: cover empty grids              | none    |
            | chore(release): hyway 1.2.0          | none    |
            | ci: cache cargo                      | none    |
            | build(deps-dev): bump typescript     | none    |

    Scenario: a breaking-change footer makes any commit major
        When the bump level of this commit message is read
            """
            fix: tidy direction parsing

            BREAKING CHANGE: Direction.parse throws on unknown input
            """
        Then the bump level should be "major"

    Scenario Outline: several commits take the largest bump
        When the bump level of the commits "<messages>" is read
        Then the bump level should be "<level>"

        Examples:
            | messages                                    | level |
            | docs: readme; test: more cases              | none  |
            | docs: readme; Tidy helpers                  | patch |
            | fix: a bug; feat: a helper; docs: readme    | minor |
            | feat: a helper; feat!: rename a helper      | major |

    Scenario Outline: bumping a version
        When "<version>" gets a "<level>" bump
        Then the version should be "<next>"

        Examples:
            | version | level | next  |
            | 1.1.0   | patch | 1.1.1 |
            | 1.1.3   | minor | 1.2.0 |
            | 1.4.2   | major | 2.0.0 |
            | 0.1.0   | patch | 0.1.1 |

    Scenario: an unknown bump level is rejected
        When "1.0.0" gets a "huge" bump
        Then it should fail with "Expected a bump level of major, minor or patch, got \"huge\""

    Scenario: a version that is not major.minor.patch is rejected
        When "1.0" gets a "patch" bump
        Then it should fail with "Expected a major.minor.patch version, got \"1.0\""

    Scenario Outline: planning a package release
        Given the package "hyway" at version "<current>"
        And its latest release tag is "<tag>"
        And the commits since that tag are "<messages>"
        When its release is planned
        Then the planned release should be "<release>"

        Examples:
            | current | tag          | messages                     | release      |
            | 1.1.0   | hyway@v1.1.0 | Add grid helpers             | hyway@v1.1.1 |
            | 1.1.0   | hyway@v1.1.0 | feat: add grid helpers       | hyway@v1.2.0 |
            | 1.1.0   | hyway@v1.1.0 | docs: readme                 | none         |
            | 1.1.0   | hyway@v1.1.0 |                              | none         |
            | 2.0.0   | hyway@v1.1.0 | Rename everything            | hyway@v2.0.0 |
            | 1.1.0   | none         |                              | hyway@v1.1.0 |

    Rule: a package with a maximum major version never releases past it
        Breaking changes bump the minor version instead, so a package stays on one major line
        until its maxMajor in packages.json is raised.

        Scenario Outline: planning a release under a maximum major version
            Given the package "hyway" at version "<current>"
            And its latest release tag is "<tag>"
            And its maximum major version is <max>
            And the commits since that tag are "<messages>"
            When its release is planned
            Then the planned release should be "<release>"

            Examples:
                | current | tag          | max | messages                     | release      |
                | 1.4.0   | hyway@v1.4.0 | 1   | feat!: rename a helper       | hyway@v1.5.0 |
                | 1.4.0   | hyway@v1.4.0 | 1   | fix: a bug; feat!: a rename  | hyway@v1.5.0 |
                | 1.4.0   | hyway@v1.4.0 | 1   | feat: add grid helpers       | hyway@v1.5.0 |
                | 1.4.0   | hyway@v1.4.0 | 1   | fix: a bug                   | hyway@v1.4.1 |
                | 1.4.0   | hyway@v1.4.0 | 2   | feat!: rename a helper       | hyway@v2.0.0 |
                | 0.3.0   | hyway@v0.3.0 | 1   | feat!: rename a helper       | hyway@v1.0.0 |
                | 1.5.0   | hyway@v1.4.0 | 1   | feat!: rename a helper       | hyway@v1.5.0 |

        Scenario: a manifest above the maximum major version is rejected
            Given the package "hyway" at version "2.0.0"
            And its latest release tag is "hyway@v1.4.0"
            And its maximum major version is 1
            And the commits since that tag are "feat!: rename a helper"
            When its release is planned
            Then it should fail with "Version 2.0.0 is above the maximum major version 1; raise maxMajor in packages.json to release it"

        Scenario Outline: release tags above the maximum major version are ignored
            Given the release tags "<tags>"
            When the latest tag under a maximum major version of <max> is picked
            Then the latest tag should be "<latest>"

            Examples:
                | tags                                                  | max | latest       |
                | hyway@v2.1.0, hyway@v2.0.0, hyway@v1.4.0, hyway@v1.3.0 | 1   | hyway@v1.4.0 |
                | hyway@v2.1.0, hyway@v2.0.0, hyway@v1.4.0               | 2   | hyway@v2.1.0 |
                | hyway@v2.0.0                                          | 1   | none         |

        Scenario: without a maximum major version the highest tag is the latest
            Given the release tags "hyway@v2.1.0, hyway@v1.4.0"
            When the latest tag is picked
            Then the latest tag should be "hyway@v2.1.0"

    Scenario: a bumped release rewrites the manifest, a first release only tags it
        Given the package "hyway" at version "1.1.0"
        And its latest release tag is "hyway@v1.1.0"
        And the commits since that tag are "fix: a bug"
        When its release is planned
        Then the manifest should need rewriting

    Scenario: an npm package's version is rewritten in package.json
        Given the npm manifest
            """
            {"name": "hyway", "version": "1.1.0", "type": "module"}
            """
        When its version is set to "1.2.0"
        Then the npm manifest's version should be "1.2.0"
        And the npm manifest should still have "type" "module"

    Scenario: package-lock files that link the npm package are updated
        Given the package-lock in "games"
            """
            {"name": "hyway-games", "version": "0.0.0", "packages": {"": {"name": "hyway-games"}, "../languages/typescript": {"name": "hyway", "version": "1.1.0"}, "node_modules/hyway": {"resolved": "../languages/typescript", "link": true}, "node_modules/other": {"version": "1.1.0"}}}
            """
        When the lockfile is updated for "hyway" in "languages/typescript" at version "1.2.0"
        Then the lock entry "../languages/typescript" should have version "1.2.0"
        And the lock entry "node_modules/other" should have version "1.1.0"
        And the lock entry "" should have no version

    Scenario: a crate's version is rewritten in Cargo.toml
        Given the Cargo manifest
            """
            [package]
            name = "hyway-core"
            version = "0.1.0"

            [dependencies]
            other = { version = "1.0.0" }
            """
        When its version is set to "0.2.0"
        Then the Cargo manifest's version should be "0.2.0"
        And the Cargo manifest should contain "other = { version = \"1.0.0\" }"

    Scenario: Cargo.lock files that use the crate by path are updated
        Given the Cargo.lock
            """
            [[package]]
            name = "hyway-core"
            version = "0.1.0"

            [[package]]
            name = "hyway-core"
            version = "0.1.0"
            source = "registry+https://github.com/rust-lang/crates.io-index"
            """
        When the lockfile is updated for "hyway-core" in "languages/rust/core" at version "0.2.0"
        Then the Cargo.lock should be
            """
            [[package]]
            name = "hyway-core"
            version = "0.2.0"

            [[package]]
            name = "hyway-core"
            version = "0.1.0"
            source = "registry+https://github.com/rust-lang/crates.io-index"
            """
