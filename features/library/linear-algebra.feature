@typescript @rust
Feature: Linear algebra
    A matrix is written with a semicolon between its rows.

    Scenario Outline: a dot product adds up the products at each place
        Then the dot product of "<vector>" and "<other vector>" should be <product>

        Examples:
            | vector | other vector | product |
            | 1,2,3  | 4,5,6        | 32      |
            | 1,0    | 0,1          | 0       |
            |        |              | 0       |

    Scenario: vectors of different lengths have no dot product
        Then the dot product of "1,2" and "1" should fail with "vectors must have the same length"

    Scenario Outline: a matrix product has a row per row and a column per column
        Then the matrix product of "<matrix>" and "<other matrix>" should be "<product>"

        Examples:
            | matrix  | other matrix | product       |
            | 1,2;3,4 | 5,6;7,8      | 19,22;43,50   |
            | 1,2     | 3;4          | 11            |
            | 1;2     | 3,4,5        | 3,4,5;6,8,10  |

    Scenario: matrices that do not fit have no product
        Then the matrix product of "1,2" and "1,2" should fail with "the first matrix must have as many columns as the second has rows"

    Scenario Outline: a transposed matrix has its rows as columns
        Then the transposed matrix of "<matrix>" should be "<transposed>"

        Examples:
            | matrix      | transposed  |
            | 1,2,3;4,5,6 | 1,4;2,5;3,6 |
            |             |             |

    Scenario Outline: a linear solution holds for every row
        Then the linear solution of "<matrix>" for "<constants>" should be "<solution>"

        Examples:
            | matrix              | constants | solution | about                         |
            | 2,1;1,3             | 5,10      | 1,3      | two equations                 |
            | 0,1;1,0             | 2,3       | 3,2      | the first pivot is 0          |
            | 1,1,1;0,2,5;2,5,-1  | 6,-4,27   | 5,3,-2   | three equations               |
            | 1,2;2,4             | 1,2       | none     | one equation says the other   |
            | 0                   | 1         | none     | nothing to divide by          |

    Scenario: a matrix that is not square has no linear solution
        Then finding the linear solution of "1,2" for "1" should fail with "the matrix must have as many rows and columns as there are constants"

    Scenario Outline: a symmetric matrix stretches its eigenvectors without turning them
        Then the symmetric eigenpairs of "<matrix>" should be "<eigenpairs>"

        Examples:
            | matrix               | eigenpairs                                               |
            | 2,1;1,2              | 3: 0.707107,0.707107; 1: 0.707107,-0.707107              |
            | 1,0;0,5              | 5: 0,1; 1: 1,0                                           |
            | 2,0,0;0,3,4;0,4,9    | 11: 0,0.447214,0.894427; 2: 1,0,0; 1: 0,0.894427,-0.447214 |
            | -2                   | -2: 1                                                    |

    Scenario Outline: other matrices have no symmetric eigenpairs
        Then finding the symmetric eigenpairs of "<matrix>" should fail with "the matrix must be symmetric"

        Examples:
            | matrix  |
            | 1,2;3,4 |
            | 1,2     |

    Scenario: a matrix sum adds the numbers at each place
        Then the matrix sum of "1,2;3,4" and "10,20;30,40" should be "11,22;33,44"

    Scenario Outline: matrices of different sizes have no sum
        Then the matrix sum of "1,2" and "<other matrix>" should fail with "matrices must have the same size"

        Examples:
            | other matrix |
            | 1            |
            | 1,2;3,4      |

    Scenario Outline: a Cholesky factor makes the matrix with its own transposed matrix
        Then the Cholesky factor of "<matrix>" should be "<factor>"

        Examples:
            | matrix                          | factor          |
            | 9                               | 3               |
            | 4,2;2,5                         | 2;1,2           |
            | 4,12,-16;12,37,-43;-16,-43,98   | 2;6,1;-8,5,3    |
            | 1,2;2,1                         | none            |
