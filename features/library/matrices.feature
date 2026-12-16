@typescript
Feature: Matrices

  Scenario: getUniqueValueIndicesFromMatrix
    Given the following trimmed matrix
      | 8 | 9 |   |
      | 8 | 9 | 3 |
      | 4 | 8 | 9 |
    When I request the unique value indices from the matrix
    Then I should get the following indices matrix
      | 1 | 2 |
      | 2 | 0 |