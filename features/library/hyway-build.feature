@typescript @rust
Feature: Building games from their hyway files

    The hyway command writes a game's code, scenarios and tests to the files they belong in.
    `build` writes the files that are not as the game's hyway files say, and `build --check`
    only lists them.

    Background:
        Given the project has each language's map
        And the project's file "games/lamp/hyway/game.hyway" is
            """
            # Lamp

            A lamp that burns out.

            ## options (*)

                level: { type: count, default: 2 }

            ## lamp state ($)

                options
                glow: count
            """
        And the project's file "games/lamp/hyway/new-lamp.hyway" is
            """
            # Lamp new lamp

            A lamp starts at the level asked for.

            ## new lamp (+)

            A new lamp.

                Where _options_
                Then set glow to level

                Scenario: A new lamp glows
                    Given a new lamp
            """

    Rule: Every file a game's hyway files write is written where it belongs

        Scenario: A build lists the files it wrote
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                wrote features/games/lamp/new-lamp.feature
                wrote games/lamp/rust/src/lib.rs
                wrote games/lamp/typescript/src/index.ts
                games/lamp: 3 of 3 files written
                """
            And the hyway command should have passed
            And "features/games/lamp/new-lamp.feature" should read
                """
                @typescript @rust
                Feature: Lamp new lamp
                    A lamp starts at the level asked for.

                    Scenario: A new lamp glows
                        Given a new lamp

                """

        Scenario: A second build has nothing to write
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And I ran the hyway command "build"
            When I run the hyway command "build"
            Then the hyway command should say
                """
                games/lamp: 0 of 3 files written
                """

        Scenario: A game with an engine and steps gets its adapters and its tests
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "games/lamp/hyway/game.hyway" is
                """
                # Lamp

                A lamp that burns out.

                ## options (*)

                    level: { type: count, default: 2 }

                ## lamp state ($)

                    options
                    glow: count

                ## Engine

                    options: level
                    shows:
                        glow
                    does:
                        restart: new lamp

                ## Steps

                    Given a new lamp
                        do new lamp with options
                """
            When I run the hyway command "build lamp"
            Then the hyway command should say
                """
                wrote features/games/lamp/new-lamp.feature
                wrote games/lamp/rust/src/lib.rs
                wrote games/lamp/rust/src/wasm.rs
                wrote games/lamp/rust/tests/cucumber/main.rs
                wrote games/lamp/rust/tests/cucumber/parsing.rs
                wrote games/lamp/rust/tests/cucumber/steps/game.rs
                wrote games/lamp/rust/tests/cucumber/world.rs
                wrote games/lamp/typescript/cucumber.yaml
                wrote games/lamp/typescript/src/index.ts
                wrote games/lamp/typescript/tests/game-steps.ts
                wrote games/lamp/typescript/tests/parsing.ts
                wrote games/lamp/typescript/tests/world.ts
                wrote games/lamp/ui/engine-rust.ts
                wrote games/lamp/ui/engine-typescript.ts
                wrote games/lamp/ui/engine.ts
                games/lamp: 15 of 15 files written
                """

    Rule: A check changes nothing and fails when a file is not as the hyway files say

        Background:
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And I ran the hyway command "build"

        Scenario: A check passes straight after a build
            When I run the hyway command "build --check"
            Then the hyway command should say
                """
                games/lamp: 3 files as written
                """
            And the hyway command should have passed

        Scenario: A check names the file that was changed by hand
            Given the project's file "games/lamp/rust/src/lib.rs" is
                """
                // by hand
                """
            When I run the hyway command "build --check lamp"
            Then the hyway command should say
                """
                games/lamp/rust/src/lib.rs is not as games/lamp/hyway writes it
                games/lamp: 1 of 3 files differ; run hyway build
                """
            And the hyway command should have failed
            And "games/lamp/rust/src/lib.rs" should read
                """
                // by hand
                """

    Rule: Written-out code is laid out by the project's own formatters

        Scenario: A formatter reads the code and gives it back laid out
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                formatters:
                    rs: node formatter.mjs {file}
                """
            And the project's file "formatter.mjs" is
                """
                process.stdin.resume();
                process.stdin.on("end", () => process.stdout.write(`laid out: ${process.argv[2]}`));
                """
            When I run the hyway command "build"
            Then "games/lamp/rust/src/lib.rs" should read
                """
                laid out: games/lamp/rust/src/lib.rs
                """

        Scenario Outline: <case> fails the build and writes nothing
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                formatters:
                    rs: <formatter>
                """
            And the project's file "refuse.mjs" is
                """
                process.stderr.write("too wide\n");
                process.exitCode = 1;
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                games/lamp: <message>
                """
            And the hyway command should have failed
            And "games/lamp/typescript/src/index.ts" should not exist

            Examples:
                | case                           | formatter       | message                                                                    |
                | A formatter that refuses       | node refuse.mjs | cannot lay out games/lamp/rust/src/lib.rs with "node refuse.mjs": too wide |
                | A formatter that is not there  | no-such-program | cannot lay out games/lamp/rust/src/lib.rs with "no-such-program": spawn no-such-program ENOENT |

    Rule: What cannot be built is said by name

        Scenario: A sentence hyway cannot read
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "games/lamp/hyway/burning.hyway" is
                """
                # Lamp burning

                ## burn (#)

                    Then sing a song
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                games/lamp: hyway cannot read this sentence yet: "sing a song"
                """
            And the hyway command should have failed

        Scenario Outline: The command <case>
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            When I run the hyway command "<command>"
            Then the hyway command should say
                """
                <message>
                """
            And the hyway command should have failed

            Examples:
                | case                      | command         | message                                            |
                | names no game             | build torch     | games/torch: no games/torch/hyway/game.hyway       |
                | is not one of hyway's     | paint           | usage: hyway build [--check] [game...]\n       hyway format [--check] [game...]\n       hyway check |
                | is left out               |                 | usage: hyway build [--check] [game...]\n       hyway format [--check] [game...]\n       hyway check |
                | has an option of no kind  | build --quickly | usage: hyway build [--check] [game...]\n       hyway format [--check] [game...]\n       hyway check |
                | names a game to check     | check lamp      | usage: hyway build [--check] [game...]\n       hyway format [--check] [game...]\n       hyway check |

        Scenario: A folder that is in no hyway project
            When I run the hyway command "build"
            Then the hyway command should say
                """
                no hyway.yaml in this folder or one above it
                """
            And the hyway command should have failed

        Scenario Outline: A hyway.yaml <case>
            Given the project's file "hyway.yaml" is
                """
                <text>
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                hyway.yaml: <message>
                """
            And the hyway command should have failed

            Examples:
                | case                                | text                        | message                                         |
                | for another version of the format   | hyway: 2                    | this hyway reads version 1 of the format, not 2 |
                | with formatters that are not a map  | {hyway: 1, formatters: all} | formatters is not a map of file endings         |
