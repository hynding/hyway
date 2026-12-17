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

  Scenario Outline: a flat square of items splits into rows, columns or boxes
    Given the items "a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p"
    When I split the items into <shape>
    Then the matrix should be "<matrix>"

    Examples:
      | shape                       | matrix                                  |
      | rows of 4                   | a,b,c,d\|e,f,g,h\|i,j,k,l\|m,n,o,p      |
      | columns of 4                | a,e,i,m\|b,f,j,n\|c,g,k,o\|d,h,l,p      |
      | boxes 2 wide and 2 high     | a,b,e,f\|c,d,g,h\|i,j,m,n\|k,l,o,p      |