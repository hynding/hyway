@typescript @rust
Feature: Parentheses in a hyway file

    What stands in parentheses is read on its own, and the text around it as though it were one word
    there. So a call may be an input of another, a sum may be worked out before a product and a
    condition may hold others. What is written out has parentheses only where its language needs them.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Barn

            ## options (*)

                low: { type: count, default: 4 }
                high: { type: count, default: 9 }

            ## weather (|)

                dry: No rain.
                wet: Rain.

            ## bird (@)

                id: count
                age: count
                at: vector

            ## barn state ($)

                options
                hens: count
                speed: number
                weather
                open: yes or no
                nests: list of count
                birds: list of bird
                rows: { type: list of list of count }
                door: vector
                way: direction
                back: direction
                wind: vector

            ## barn event (!)

                land: { at: vector, worth: count }
            """

    Rule: A part of a sum or product is worked out first

        Scenario Outline: <value>
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing <type>
                    Then give <value>
                """
            When I write the hyway item "figure" in typescript
            Then the written text should hold:
                """
                return <typescript>;
                """
            When I write the hyway item "figure" in rust
            Then the written text should hold:
                """
                {
                        <rust>
                    }
                """

            Examples:
                | type     | value                                | typescript                                             | rust                                             |
                | *number* | (speed + 1) * 2                      | (state.speed + 1) * 2                                  | (self.speed + 1.0) * 2.0                         |
                | *number* | speed * (2 - speed)                  | state.speed * (2 - state.speed)                        | self.speed * (2.0 - self.speed)                  |
                | *number* | speed - (2 - speed)                  | state.speed - (2 - state.speed)                        | self.speed - (2.0 - self.speed)                  |
                | *number* | speed - 2 - speed                    | state.speed - 2 - state.speed                          | self.speed - 2.0 - self.speed                    |
                | *number* | speed / (speed / 2)                  | state.speed / (state.speed / 2)                        | self.speed / (self.speed / 2.0)                  |
                | *number* | -(speed + 1)                         | -(state.speed + 1)                                     | -(self.speed + 1.0)                              |
                | *number* | (smaller of speed and 2) + 1         | Math.min(state.speed, 2) + 1                           | self.speed.min(2.0) + 1.0                        |
                | *number* | (1 when open, otherwise 2) * speed   | (state.open ? 1 : 2) * state.speed                     | (if self.open { 1.0 } else { 2.0 }) * self.speed |
                | *count*  | (hens + 1) divided down by (low + 2) | Math.floor((state.hens + 1) / (state.options.low + 2)) | (self.hens + 1) / (self.options.low + 2)         |
                | *count*  | (hens + 1) modulo 3                  | (state.hens + 1) % 3                                   | (self.hens + 1) % 3                              |

    Rule: A call may be an input of another

        Scenario Outline: <value>
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing <type>
                    Then give <value>
                """
            When I write the hyway item "figure" in typescript
            Then the written text should hold:
                """
                return <typescript>;
                """
            When I write the hyway item "figure" in rust
            Then the written text should hold:
                """
                {
                        <rust>
                    }
                """

            Examples:
                | type        | value                                                                    | typescript                                                                             | rust                                                                                                                                     |
                | *number*    | vector length of (vector difference of door, wind)                       | getVectorLength(getVectorDifference(state.door, state.wind))                           | vector_length(vector_difference(self.door, self.wind))                                                                                   |
                | *number*    | vector length of (vector sum of (vector difference of door, wind), wind) | getVectorLength(getVectorSum(getVectorDifference(state.door, state.wind), state.wind)) | vector_length(vector_sum(vector_difference(self.door, self.wind), self.wind))                                                            |
                | *number*    | (vector length of door) + 1                                              | getVectorLength(state.door) + 1                                                        | vector_length(self.door) + 1.0                                                                                                           |
                | *number*    | x of (vector sum of door, wind)                                          | getVectorSum(state.door, state.wind).x                                                 | vector_sum(self.door, self.wind).x                                                                                                       |
                | *count*     | length of (those _bird_ in birds where age of bird > 3)                  | state.birds.filter((bird) => bird.age > 3).length                                      | self.birds.iter().copied().filter(\|&bird\| bird.age > 3).count()                                                                        |
                | *count*     | (length of nests) + 1                                                    | state.nests.length + 1                                                                 | self.nests.len() + 1                                                                                                                     |
                | *count*     | age of (first of birds)                                                  | getRequiredItem(state.birds, 0).age                                                    | self.birds[0].age                                                                                                                        |
                | *count*     | age of (last of (those _bird_ in birds where age of bird > 3))           | getRequiredItem(state.birds.filter((bird) => bird.age > 3).slice(-1), 0).age           | self.birds.iter().copied().filter(\|&bird\| bird.age > 3).collect::<Vec<_>>().into_iter().next_back().expect("the list has an item").age |
                | *count*     | last of (each _bird_ in birds as (age of bird) + 1)                      | getRequiredItem(state.birds.map((bird) => bird.age + 1).slice(-1), 0)                  | self.birds.iter().copied().map(\|bird\| bird.age + 1).collect::<Vec<_>>().into_iter().next_back().expect("the list has an item")         |
                | *count*     | last of (last of rows)                                                   | getRequiredItem(getRequiredItem(state.rows, state.rows.length - 1).slice(-1), 0)       | self.rows[self.rows.len() - 1][self.rows[self.rows.len() - 1].len() - 1]                                                                 |
                | *number*    | mean of (each _bird_ in birds as x of at of bird)                        | getMean(state.birds.map((bird) => bird.at.x))                                          | mean(&self.birds.iter().copied().map(\|bird\| bird.at.x).collect::<Vec<_>>())                                                            |
                | *direction* | opposite direction of (way when open, otherwise back)                    | getOppositeDirection(state.open ? state.way : state.back)                              | (if self.open { self.way } else { self.back }).opposite()                                                                                |
                | *integer*   | x of (direction delta of (opposite direction of way))                    | DIRECTION_DELTAS[getOppositeDirection(state.way)].x                                    | i64::from(stepped_point(GridPoint { x: 0, y: 0 }, self.way.opposite()).x)                                                                |

    Rule: A list may be made of another that is made in the same line

        Scenario Outline: <value>
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing <type>
                    Then give <value>
                """
            When I write the hyway item "figure" in typescript
            Then the written text should hold:
                """
                return <typescript>;
                """
            When I write the hyway item "figure" in rust
            Then the written text should hold:
                """
                {
                        <rust>
                    }
                """

            Examples:
                | type           | value                                                                                                      | typescript                                                                                        | rust                                                                                                                                    |
                | list of count  | each _age_ in (each _bird_ in birds as age of bird) as age * 2                                             | state.birds.map((bird) => bird.age).map((age) => age * 2)                                         | self.birds.iter().copied().map(\|bird\| bird.age).map(\|age\| age * 2).collect()                                                        |
                | list of count  | each _bird_ in (those _other_ in birds where age of other > 3) as age of bird                              | state.birds.filter((other) => other.age > 3).map((bird) => bird.age)                              | self.birds.iter().copied().filter(\|&other\| other.age > 3).map(\|bird\| bird.age).collect()                                            |
                | list of count  | each _row_ in rows as length of row                                                                        | state.rows.map((row) => row.length)                                                               | self.rows.iter().map(Vec::len).collect()                                                                                                |
                | list of count  | (each _bird_ in birds as age of bird) followed by nests                                                    | [...state.birds.map((bird) => bird.age), ...state.nests]                                          | self.birds.iter().copied().map(\|bird\| bird.age).chain(self.nests.iter().copied()).collect()                                           |
                | list of count  | hens followed by (nests without its first)                                                                 | [state.hens, ...state.nests.slice(1)]                                                             | std::iter::once(self.hens).chain(self.nests.iter().skip(1).copied()).collect()                                                          |
                | list of count  | (each _bird_ in birds as age of bird) without its first                                                    | state.birds.map((bird) => bird.age).slice(1)                                                      | self.birds.iter().copied().map(\|bird\| bird.age).skip(1).collect()                                                                     |
                | list of *bird* | (those _bird_ in birds where age of bird > 3) followed by (those _other_ in birds where age of other <= 3) | [...state.birds.filter((bird) => bird.age > 3), ...state.birds.filter((other) => other.age <= 3)] | self.birds.iter().copied().filter(\|&bird\| bird.age > 3).chain(self.birds.iter().copied().filter(\|&other\| other.age <= 3)).collect() |
                | list of *bird* | birds without its first                                                                                    | state.birds.slice(1)                                                                              | self.birds.iter().skip(1).copied().collect()                                                                                            |

    Rule: A condition may hold others

        Scenario Outline: <condition>
            Given the hyway topic:
                """
                # Barn asking

                ## odd (?)

                    Then give no when <condition>
                    give yes

                ## fine (?)

                    Then give no unless <condition>
                    give yes
                """
            When I write the hyway item "odd" in typescript
            Then the written text should hold:
                """
                if (<typescript>) return false;
                """
            When I write the hyway item "fine" in typescript
            Then the written text should hold:
                """
                if (<typescript opposite>) return false;
                """
            When I write the hyway item "odd" in rust
            Then the written text should hold:
                """
                if <rust> {
                """
            When I write the hyway item "fine" in rust
            Then the written text should hold:
                """
                if <rust opposite> {
                """

            Examples:
                | condition                                                   | typescript                                                                | typescript opposite                                                             | rust                                                                                    | rust opposite                                                                               |
                | open and (hens > 3 or weather is wet)                       | state.open && (state.hens > 3 \|\| state.weather === "wet")               | !state.open \|\| (state.hens <= 3 && state.weather !== "wet")                   | self.open && (self.hens > 3 \|\| self.weather == Weather::Wet)                          | !self.open \|\| (self.hens <= 3 && self.weather != Weather::Wet)                            |
                | not (open and hens > 3)                                     | !state.open \|\| state.hens <= 3                                          | state.open && state.hens > 3                                                    | !self.open \|\| self.hens <= 3                                                          | self.open && self.hens > 3                                                                  |
                | not (open or hens > 3) and weather is wet                   | !state.open && state.hens <= 3 && state.weather === "wet"                 | state.open \|\| state.hens > 3 \|\| state.weather !== "wet"                     | !self.open && self.hens <= 3 && self.weather == Weather::Wet                            | self.open \|\| self.hens > 3 \|\| self.weather != Weather::Wet                              |
                | open or not (hens > 3 and weather is wet)                   | state.open \|\| state.hens <= 3 \|\| state.weather !== "wet"              | !state.open && state.hens > 3 && state.weather === "wet"                        | self.open \|\| self.hens <= 3 \|\| self.weather != Weather::Wet                         | !self.open && self.hens > 3 && self.weather == Weather::Wet                                 |
                | (hens > 3) is (hens > low)                                  | (state.hens > 3) === (state.hens > state.options.low)                     | (state.hens > 3) !== (state.hens > state.options.low)                           | (self.hens > 3) == (self.hens > self.options.low)                                       | (self.hens > 3) != (self.hens > self.options.low)                                           |
                | (hens + 1) * 2 > 9                                          | (state.hens + 1) * 2 > 9                                                  | (state.hens + 1) * 2 <= 9                                                       | (self.hens + 1) * 2 > 9                                                                 | (self.hens + 1) * 2 <= 9                                                                    |
                | nests has (hens + 1)                                        | state.nests.includes(state.hens + 1)                                      | !state.nests.includes(state.hens + 1)                                           | self.nests.contains(&(self.hens + 1))                                                   | !self.nests.contains(&(self.hens + 1))                                                      |
                | (those _bird_ in birds where age of bird > 3) is empty      | !state.birds.some((bird) => bird.age > 3)                                 | state.birds.some((bird) => bird.age > 3)                                        | !self.birds.iter().copied().any(\|bird\| bird.age > 3)                                  | self.birds.iter().copied().any(\|bird\| bird.age > 3)                                       |
                | (those _bird_ in birds where age of bird > 3) is not empty  | state.birds.some((bird) => bird.age > 3)                                  | !state.birds.some((bird) => bird.age > 3)                                       | self.birds.iter().copied().any(\|bird\| bird.age > 3)                                   | !self.birds.iter().copied().any(\|bird\| bird.age > 3)                                      |
                | (any _bird_ in birds where age of bird > 3) and open        | state.birds.some((bird) => bird.age > 3) && state.open                    | !state.birds.some((bird) => bird.age > 3) \|\| !state.open                      | self.birds.iter().copied().any(\|bird\| bird.age > 3) && self.open                      | !self.birds.iter().copied().any(\|bird\| bird.age > 3) \|\| !self.open                      |
                | vector length of (vector difference of door, wind) < 5      | getVectorLength(getVectorDifference(state.door, state.wind)) < 5          | getVectorLength(getVectorDifference(state.door, state.wind)) >= 5               | vector_length(vector_difference(self.door, self.wind)) < 5.0                            | vector_length(vector_difference(self.door, self.wind)) >= 5.0                               |
                | (open when hens > 3, otherwise weather is wet) and hens < 9 | (state.hens > 3 ? state.open : state.weather === "wet") && state.hens < 9 | (!(state.hens > 3 ? state.open : state.weather === "wet")) \|\| state.hens >= 9 | (if self.hens > 3 { self.open } else { self.weather == Weather::Wet }) && self.hens < 9 | !(if self.hens > 3 { self.open } else { self.weather == Weather::Wet }) \|\| self.hens >= 9 |

    Rule: Any sentence may hold parentheses

        Background:
            Given the hyway topic:
                """
                # Barn settling

                ## settle (#)

                    Where _limit_ is *count*
                    But refuses when limit < (low + 1) * 2 with "the limit (a count) is low, or not"
                    Then each _bird_ in (those _other_ in birds where age of other > 3)
                        add age of bird to hens
                    add (1 when open, otherwise 2) to hens
                    set door to vector sum of (vector difference of door, wind), wind
                    set wind to a vector with x -> (x of (vector sum of door, wind)), y -> 0
                    emit land with at -> (vector sum of door, wind), worth -> (smaller of hens and limit)
                """

        Scenario: in typescript
            When I write the hyway item "settle" in typescript
            Then the written text should be:
                """
                export function settle(state: BarnState, limit: number): TickResult {
                  const events: BarnEvent[] = [];
                  let barn = state;
                  if (limit < (barn.options.low + 1) * 2) {
                    throw new RangeError("the limit (a count) is low, or not");
                  }
                  for (const bird of barn.birds.filter((other) => other.age > 3)) {
                    barn = { ...barn, hens: barn.hens + bird.age };
                  }
                  barn = { ...barn, hens: barn.hens + (barn.open ? 1 : 2), door: getVectorSum(getVectorDifference(barn.door, barn.wind), barn.wind) };
                  barn = { ...barn, wind: { x: getVectorSum(barn.door, barn.wind).x, y: 0 } };
                  events.push({ type: "land", at: getVectorSum(barn.door, barn.wind), worth: Math.min(barn.hens, limit) });
                  return { state: barn, events };
                }
                """

        Scenario: in rust
            When I write the hyway item "settle" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When its input is refused, with the message that says why.
                    pub fn settle(&mut self, limit: usize) -> Vec<BarnEvent> {
                        let mut events = Vec::new();
                        assert!(limit >= (self.options.low + 1) * 2, "the limit (a count) is low, or not");
                        for &bird in &self.birds.iter().copied().filter(|&other| other.age > 3).collect::<Vec<_>>() {
                            self.hens += bird.age;
                        }
                        self.hens += if self.open { 1 } else { 2 };
                        self.door = vector_sum(vector_difference(self.door, self.wind), self.wind);
                        self.wind = Vector { x: vector_sum(self.door, self.wind).x, y: 0.0 };
                        events.push(BarnEvent::Land { at: vector_sum(self.door, self.wind), worth: self.hens.min(limit) });
                        events
                    }
                """

        Scenario: Rust says that reading the last item of a list it makes may panic
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing *count*
                    Then give last of (each _bird_ in birds as age of bird)
                """
            When I write the hyway item "figure" in rust
            Then the written text should hold:
                """
                    /// # Panics
                    ///
                    /// When a list whose last item it reads is empty.
                """

        Scenario: formatting keeps the parentheses
            When I format the hyway file "games/barn/hyway/settling.hyway":
                """
                # Barn settling

                ## settle (#)

                    Then set door to vector sum of (vector difference of door, wind), wind
                    add (1 when open, otherwise 2) to hens when not (open and (hens > 3 or hens is 2))
                """
            Then the hyway file should be as it was

    Rule: What cannot be read as it is meant is refused

        Scenario Outline: <value>
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing <type>
                    Then give <value>
                """
            Then writing the hyway item "figure" in rust should fail with '<problem>'

            Examples:
                | type            | value                                                         | problem                                                                                                                 |
                | *number*        | vector length of vector difference of door, wind              | hyway cannot call "vector length" with 2 inputs: it takes 1. If one of them is a call, put it in parentheses             |
                | *vector*        | vector difference of door                                     | hyway cannot call "vector difference" with 1 input: it takes 2. If one of them is a call, put it in parentheses          |
                | *count*         | (hens + 1                                                     | hyway cannot find the name "(hens"                                                                                      |
                | list of *count* | (each _bird_ in birds as age of bird) without its last        | hyway cannot write "without its last" of a list that is made in the same line: name the list with `let` first            |

        Scenario: a call with the wrong number of inputs is refused in typescript too
            Given the hyway topic:
                """
                # Barn asking

                ## figure (%)

                    Providing *number*
                    Then give vector length of vector difference of door, wind
                """
            Then writing the hyway item "figure" in typescript should fail with 'hyway cannot call "vector length" with 2 inputs: it takes 1. If one of them is a call, put it in parentheses'
