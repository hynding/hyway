@typescript
Feature: Steps that look into what a game reported and what its options say

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Pond

            ## bank (|)

                north bank: The shady one.
                south bank: The sunny one.

            ## options (*)

                width: { type: count, default: 8 }
                bank: { type: bank, default: south bank }
                banks: { type: list of bank, default: "north bank, south bank" }
                hop limit: { type: count or nothing, default: 30 }
                has frogs: { type: yes or no, default: no }

            ## leap (@)

            One hop of a frog.

                from: grid point
                to: grid point

            ## pond event (!)

                croak:
                    volume: count
                hop:
                    leaps: list of leap
                bloom:
                    spots: list of grid point

            ## pond state ($)

                options
                lilies: list of grid point

            ## new pond (+)

                Where _options_
                Then set lilies to no grid points

            ## Steps

                Given the options
                    fill options from the table
                When I start a pond
                    do new pond with options
                When the frogs hop
                    do hop
                Then the leaps should number _count_
                    let _hops_ be leaps of each hop in events
                    let _leaps_ be flattened list of hops
                    expect length of leaps is count
                Then a frog should leap from _start_
                    where _start_ is *grid point* written "x,y"
                    let _hops_ be leaps of each hop in events
                    let _leaps_ be flattened list of hops
                    expect any _leap_ in leaps where from of leap is start
                Then the croaks should be _volumes_
                    let _heard_ be volume of each croak in events
                    expect heard is volumes
                Then something should have happened
                    expect events is not empty
                Then nothing should have happened
                    expect events is empty
                Then the pond should have lilies
                    expect not lilies is empty
            """
        And the hyway topic:
            """
            # Pond hopping

            ## hop (#)

            Every frog hops.

                Then emit croak with volume -> 1

            ## full pond (+)

            A pond with a lily everywhere.

                Where _options_
                Then let _spots_ be grid points of a grid size with width -> width, height -> 1
                set lilies to spots
                emit bloom with spots -> spots
            """

    Rule: A field of each event of a kind is a list of what they carried

        Scenario Outline: <case> in <language>
            When I write the game's steps in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | case                      | language   | text |
                | a list each event carries    | typescript | const hops = events.flatMap((event) => (event.type === "hop" ? [event.leaps] : [])); |
                | a list each event carries    | rust       | PondEvent::Hop { leaps, .. } => Some(leaps.clone()),                                 |
                | a number each event carries  | typescript | assert.equal(heard.map(String).join(","), volumes);                                  |
                | a number each event carries  | rust       | PondEvent::Croak { volume, .. } => Some(*volume),                                    |
                | a placeholder in a search    | typescript | assert.ok(leaps.some((leap) => isSameGridPoint(leap.from, start)));                  |
                | a placeholder in a search    | rust       | assert!(leaps.iter().copied().any(\|leap\| leap.from == start));                     |
                | options that are not copied  | rust       | PondState::new_pond(world.options.clone())                                           |

    Rule: Rust shows what a list held when it should have been empty, or should not

        Scenario Outline: <case>
            When I write the game's steps in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | case                        | text                                    |
                | a list that must have items | assert_ne!(events.as_slice(), []);      |
                | a list that must have none  | assert_eq!(events.as_slice(), []);      |
                | a list that must not be so  | assert_ne!(game.lilies.as_slice(), []); |

    Rule: The options table reads every type an option may have

        Scenario: the options in typescript
            When I write the game's parsing in typescript
            Then the written text should hold:
                """
                width: (value) => ({ width: Number(value) }),
                bank: (value) => ({ bank: parseBank(value) }),
                banks: (value) => ({ banks: value.split(",").map(parseBank) }),
                "hop limit": (value) => ({ hopLimit: value === "none" ? null : Number(value) }),
                "has frogs": (value) => ({ hasFrogs: value === "true" }),
                """

        Scenario: the options in rust
            When I write the game's parsing in rust
            Then the written text should hold:
                """
                "width" => options.width = value.parse().expect("width"),
                "bank" => options.bank = parse_bank(value),
                "banks" => options.banks = value.split(',').map(parse_bank).collect(),
                "hop limit" => { options.hop_limit = (value != "none").then(|| value.parse().expect("hop limit")); }
                "has frogs" => options.has_frogs = value == "true",
                """

    @rust
    Rule: Rust clones a name only where something later reads it

        Scenario: a list kept in the state and reported after it
            When I write the hyway item "full pond" in rust
            Then the written text should hold:
                """
                lilies: spots.clone()
                """
            And the written text should hold:
                """
                PondEvent::Bloom { spots }
                """
