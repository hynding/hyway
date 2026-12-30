@typescript @rust
Feature: The hyway language's pages of worlds that move past

    Figures have poses, the land scrolls by and a steady clock ticks. A key may do something only
    under a condition, cards say what to do, and the page's address may set some options.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Skater

            A skater on a street.

            ## ticks per second = 50

            ## options (*)

                top speed: { type: count, default: 9 }
                lives: { type: count, default: 3 }
                wind: { type: count, default: 1 }

            ## hazard (|)

                cone: Small.
                truck: Large.

            ## status (|)

                ready: Not yet.
                rolling: On the move.
                lost: Fallen.

            ## obstacle (@)

                hazard
                place: count
                age: count

            ## event (!)

                bump:
                    place: count

            ## skater state ($)

                options
                status
                distance: count
                resting: count
                obstacles: list of obstacle

            ## new skater (+)

                Where _options_
                Then set status to ready
                set distance to 0
                set resting to 0
                set obstacles to no obstacles

            ## push (#)

                Then set status to rolling

            ## steer (#)

                Where _direction_
                Then set status to rolling

            ## tick (#)

                Then add 1 to distance
                emit bump with place -> distance

            ## Engine

                options: top speed, lives
                shows:
                    status
                    distance
                    resting
                    obstacles
                does:
                    push
                    steer
                    tick
                    restart: new skater
            """

    Rule: A page poses its figures, scrolls the land and keeps a steady pace

        Background:
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater
                    keys:
                        up: push unless status is rolling
                        down: push
                        space: push when resting < 9
                        enter: restart
                    ticks: ticks per second each second while status is rolling
                    leaving: push unless status is lost
                    address: top speed, lives
                    overlay unless swaying:
                        | status | text      |
                        | ready  | Push off  |
                        | lost   | You fell  |
                    guide when status is ready:
                        | picture      | key | text              |
                        | cone         | ↑   | Jump <the> cone   |
                        | street light | →   | Look up           |

                ## swaying (?)

                    Then give resting < length of "falling over" in skater + 5

                ## pose (%)

                    Providing *text*
                    Then give "falling over" when status is lost, otherwise "rolling"

                ## status word (%)

                    Providing *text*
                    Then give "{status}"

                ## width = 40

                ## height = 20

                ## Pictures

                    skater: 4 wide, 6.5 high, 5 frames
                        rolling: 0, 1, every 3 ticks, over and over
                        falling over: 2, 3, 4, every 6 ticks
                    cone: 2 wide, 2 high
                    truck: 9 wide, 6 high, 2 frames
                        rolling: 1
                    street light: 1 wide, 10 high

                ## Board

                    Then draw street at 0 across, 15 down, 8 wide, 5 high, scrolling by distance * 0.5
                    each _obstacle_ in obstacles
                        draw {hazard of obstacle} at place of obstacle across, 15 down
                            standing
                            posed: "rolling", for age of obstacle
                        draw {hazard of obstacle} at 0 across, 0 down
                    draw street light at 3 across, 15 down, 2 wide, standing
                    draw truck at 9 across, 9 down
                    draw skater at 5 across, 15 down, standing
                        posed: pose, for resting
                """

        Scenario Outline: the page has <what>
            When I write the page file "ui/page.ts" of the game "skater"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                                 | code                                                                                                                                                                       |
                | a pose that plays over and over      | rolling: { frames: [0, 1], ticksPerFrame: 3, loop: true },                                                                                                                 |
                | a pose that plays once               | "falling over": { frames: [2, 3, 4], ticksPerFrame: 6, loop: false },                                                                                                      |
                | a pose of one frame                  | rolling: { frames: [1], ticksPerFrame: 1, loop: false },                                                                                                                   |
                | its pictures checked by their type   | } satisfies Record<string, PosedPicture>;                                                                                                                                  |
                | what poses a picture                 | import { getPosedFrame, getPoseTicks, type BoardScene, type BoardSprite, type GamePage, type PageOverlay, type PosedPicture } from "hyway/web";                            |
                | how long a pose plays                | return state.resting < getPoseTicks(PICTURES.skater, "falling over") + 5;                                                                                                  |
                | a choice's word as a text            | return state.status;                                                                                                                                                       |
                | land that scrolls                    | sprites.push({ url: "../svg/street.svg", at: { x: 0, y: 15 }, size: { width: 8, height: 5 }, scrolledBy: snapshot.distance * 0.5 });                                       |
                | a figure in a pose                   | sprites.push({ url: PICTURES.skater.url, size: PICTURES.skater.size, frame: getPosedFrame(PICTURES.skater, getPose(snapshot), snapshot.resting), at: { x: 5, y: 15 }, isStanding: true }); |
                | a picture named by a choice          | sprites.push({ url: PICTURES[obstacle.hazard].url, size: PICTURES[obstacle.hazard].size, frame: getPosedFrame(PICTURES[obstacle.hazard], "rolling", obstacle.age), at: { x: obstacle.place, y: 15 }, isStanding: true }); |
                | a choice that may have more frames   | sprites.push({ url: PICTURES[obstacle.hazard].url, size: PICTURES[obstacle.hazard].size, frame: { index: 0, count: PICTURES[obstacle.hazard].frames }, at: { x: 0, y: 0 } }); |
                | a size the drawing says itself       | sprites.push({ url: PICTURES.streetLight.url, at: { x: 3, y: 15 }, size: 2, isStanding: true });                                                                           |
                | the first of a picture's frames      | sprites.push({ url: PICTURES.truck.url, size: PICTURES.truck.size, frame: { index: 0, count: PICTURES.truck.frames }, at: { x: 9, y: 9 } });                               |
                | a direction with a condition         | case "up": if (snapshot.status !== "rolling") engine.push(); break;                                                                                                        |
                | a direction without one              | case "down": engine.push(); break;                                                                                                                                         |
                | a function of what is shown too      | onDirection: (direction, snapshot) => {                                                                                                                                    |
                | a key with a condition               | { code: "Space", canPress: (snapshot) => snapshot.resting < 9, press: () => { engine.push(); } },                                                                          |
                | a key without one                    | { code: "Enter", press: () => { engine.restart(); } },                                                                                                                     |
                | leaving with an unless               | onLeave: (snapshot) => { if (snapshot.status !== "lost") engine.push(); },                                                                                                 |

        Scenario: the clock ticks so often each second
            When I write the page file "ui/page.ts" of the game "skater"
            Then the written text should hold:
                """
                clock: {
                stepMs: 1000 / 50,
                isRunning: (snapshot) => snapshot.status === "rolling",
                tick: () => { engine.tick(); },
                },
                """

        Scenario: the overlay waits, and the guide shows with it
            When I write the page file "ui/page.ts" of the game "skater"
            Then the written text should hold:
                """
                if (isSwaying(snapshot)) return null;
                const hasGuide = snapshot.status === "ready";
                switch (snapshot.status) {
                case "ready": return { text: "Push off", hasGuide };
                """

        Scenario: the guide's cards show the first frame of each picture, a tall one by its bottom
            When I write the page file "ui/dom-canvas/index.html" of the game "skater"
            Then the written text should hold:
                """
                <p id="overlay-text"></p>
                <ul id="overlay-guide" class="guide" hidden>
                <li>
                <div class="guide-picture" style="aspect-ratio: 2 / 2; background: url(../svg/cone.svg) 0 100% / 100% 100% no-repeat"></div>
                <kbd>↑</kbd>
                <span>Jump &lt;the&gt; cone</span>
                </li>
                <li>
                <div class="guide-picture" style="aspect-ratio: 1 / 3; background: url(../svg/street-light.svg) 0 100% / 100% 333.33% no-repeat"></div>
                <kbd>→</kbd>
                <span>Look up</span>
                </li>
                </ul>
                </div>
                """

        Scenario Outline: the address sets options of the game in <language>
            When I write the page file "ui/dom-canvas/<language>.ts" of the game "skater"
            Then the written text should hold:
                """
                import { getAddressNumbers } from "hyway/web/pages/getAddressNumbers";
                import { startGamePage } from "hyway/web/pages/startGamePage";
                import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
                """
            And the written text should hold:
                """
                const options = { ...DEFAULT_OPTIONS, ...getAddressNumbers(location.search, ["topSpeed", "lives"]) };
                const engine = <engine>;
                """

            Examples:
                | language   | engine                                                              |
                | typescript | createTypeScriptEngine(options)                                     |
                | rust       | createRustEngine(new SkaterGame(options.topSpeed, options.lives))   |

    Rule: What always holds needs no condition

        Scenario Outline: <what>
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater
                    <said>
                    overlay:
                        | status | text |
                        | lost   | Oh   |
                    guide:
                        | picture | key | text |
                        | cone    | ↑   | Jump |

                ## width = 40

                ## height = 20

                ## Pictures

                    cone: 2 wide, 2 high

                ## Board

                    Then draw cone at 0 across, 0 down
                """
            When I write the page file "ui/page.ts" of the game "skater"
            Then the written text should hold:
                """
                <code>
                """

            Examples:
                | what                       | said                         | code                                                                                                       |
                | a guide that always shows  | help: Skate.                 | const hasGuide = true;                                                                                     |
                | a clock that always runs   | ticks: 20 each second        | isRunning: () => true,                                                                 |
                | a picture without poses    | help: Skate.                 | poses: {},                   |
                | no posing, no import of it | help: Skate.                 | import type { BoardScene, BoardSprite, GamePage, PageOverlay, PosedPicture } from "hyway/web";             |

        Scenario: the arrows together may have a condition
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater
                    keys:
                        arrows: steer when status is rolling

                ## width = 40

                ## height = 20

                ## Board

                    Then draw cone at 0 across, 0 down
                """
            When I write the page file "ui/page.ts" of the game "skater"
            Then the written text should hold:
                """
                onDirection: (direction, snapshot) => { if (snapshot.status === "rolling") engine.steer(direction); },
                """

    Rule: What a page cannot show or do is refused

        Scenario Outline: <what> is refused
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater
                    <page>

                ## width = 40

                ## height = 20

                ## Pictures

                    skater: 4 wide, 6 high, 5 frames
                        rolling: 0, 1, every 3 ticks
                    cone: 2 wide, 2 high

                ## Board

                    Then draw <drawing> at 0 across, 0 down
                        posed: <posed>
                """
            Then writing the page of the game "skater" should fail with:
                """
                <message>
                """

            Examples:
                | what                             | page                              | drawing  | posed                        | message                                                                                      |
                | a pose the picture does not have | help: Skate.                      | skater   | "singing", for 1             | hyway cannot find the pose "singing" of "skater"                                             |
                | a pose that is no text           | help: Skate.                      | skater   | distance, for 1              | hyway cannot pose a picture as what is no text                                               |
                | a posed picture with no poses    | help: Skate.                      | street   | "rolling", for 1             | hyway cannot pose what is not under "## Pictures": "draw street at 0 across, 0 down"         |
                | a choice with a word left out    | help: Skate.                      | {hazard of first of obstacles} | "rolling", for 1 | hyway cannot find "truck" under "## Pictures"                                      |
                | how long an unknown picture plays | help: Skate.                     | skater   | "rolling", for length of "rolling" in tram | hyway cannot find "tram" under "## Pictures"                                   |
                | a pace that is no number         | ticks: resting each second        | skater   | "rolling", for 1             | hyway cannot tick "each second" so often: that is no number of the game's                    |
                | an address of what is no option  | address: top speed, wind          | skater   | "rolling", for 1             | hyway cannot find "wind" among the options of the engine                                     |
                | a clock without a pace           | ticks: often                      | skater   | "rolling", for 1             | hyway cannot read "ticks: often" in a page                                                   |
                | a condition on what has none     | shows when status is lost: x      | skater   | "rolling", for 1             | hyway cannot read "shows when status is lost:" in a page                                     |

        Scenario Outline: under `<label>`, <what> is refused
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater
                    address: lives
                    <label>:
                        <first>
                        <second>

                ## width = 40

                ## height = 20

                ## Board

                    Then draw skater at 0 across, 0 down
                """
            Then writing the page of the game "skater" should fail with:
                """
                <message>
                """

            Examples:
                | label    | what                         | first                         | second                   | message                                                                             |
                | settings | what the address sets too    | Lives: lives, from 1 to 9     | Top: top speed, from 1 to 9 | hyway cannot take some options from the address of a page with settings: say "address: settings" |
                | guide    | a guide with no overlay      | \| picture \| key \| text \|  | \| cone \| ↑ \| Jump \|  | hyway cannot show a guide on a page with no overlay to show it in                   |
                | guide    | a guide with other columns   | \| key \| text \|             | \| ↑ \| Jump \|          | hyway cannot read "\| key \| text \|" in a page                                     |

        Scenario Outline: <what> under "Pictures" is refused
            Given the hyway topic:
                """
                # Skater page

                ## Page

                    title: Skater

                ## width = 40

                ## height = 20

                ## Pictures

                    skater: <measures>
                        rolling: <pose>

                ## Board

                    Then draw skater at 0 across, 0 down
                """
            Then writing the page of the game "skater" should fail with:
                """
                <message>
                """

            Examples:
                | what                             | measures                   | pose                    | message                                                                          |
                | a picture without a height       | 4 wide                     | 0                       | hyway cannot read "skater: 4 wide" in a page                                     |
                | a pose of no frame               | 4 wide, 6 high, 2 frames   | fast                    | hyway cannot read "rolling: fast" in a page                                      |
                | frames with no pace              | 4 wide, 6 high, 2 frames   | 0, 1                    | hyway cannot read "rolling: 0, 1" in a page                                      |
                | frames with a pace of nothing    | 4 wide, 6 high, 2 frames   | 0, 1, every 0 ticks     | hyway cannot read "rolling: 0, 1, every 0 ticks" in a page                       |
                | a frame the picture has not      | 4 wide, 6 high, 2 frames   | 0, 2, every 3 ticks     | hyway cannot find every frame of "rolling": "skater" has 2, and the first is 0   |

        Scenario: a steady clock on a page that reads events is refused
            Given the hyway game:
                """
                # Bumper

                Bumps along.

                ## options (*)

                    lives: { type: count, default: 3 }

                ## event (!)

                    bump: {}

                ## bumper state ($)

                    options
                    bumps: count

                ## new bumper (+)

                    Where _options_
                    Then set bumps to 0

                ## tick (#)

                    Then add 1 to bumps
                    emit bump

                ## Engine

                    options: lives
                    reports: events
                    shows:
                        bumps
                    does:
                        tick
                """
            And the hyway topic:
                """
                # Bumper page

                ## Page

                    title: Bumper
                    message: heard
                    ticks: 50 each second

                ## heard (%)

                    Providing *text*
                    Then give "{length of events} bumps"

                ## width = 4

                ## height = 2

                ## Board

                    Then draw bumper at 0 across, 0 down
                """
            Then writing the page of the game "bumper" should fail with:
                """
                hyway cannot tick "each second" on a page that reads events: one frame may take several ticks
                """

        Scenario: how long a pose plays is for pages only, so rust does not write it
            Given the hyway topic:
                """
                # Skater sums

                ## sum (%)

                    Providing *count*
                    Then give length of "rolling" in skater
                """
            Then writing the hyway item "sum" in rust should fail with 'hyway cannot write how long a pose plays in rust'
