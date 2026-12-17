@typescript
Feature: Units

    Scenario Outline: Unit names map to their symbols
        Then the <kind> unit "<name>" should be "<symbol>"

        Examples:
            | kind   | name          | symbol |
            | length | nauticalMiles | nmi    |
            | mass   | poundForce    | lbf    |
            | time   | microsecond   | μs     |

    Scenario Outline: A length converts to meters
        Then <amount> "<unit>" should be <meters> meters

        Examples:
            | amount | unit | meters |
            | 2      | km   | 2000   |
            | 3      | ft   | 0.9144 |
            | 1      | nmi  | 1852   |
