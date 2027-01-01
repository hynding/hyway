@typescript @rust
Feature: Bayesian inference

    Scenario Outline: a posterior weighs what was likely before by what was seen
        Then the posterior of "<priors>" after "<likelihoods>" should be "<posterior>"

        Examples:
            | priors    | likelihoods | posterior           | about                          |
            | 0.5,0.5   | 0.9,0.3     | 0.75,0.25           | both as likely before          |
            | 0.01,0.99 | 0.9,0.05    | 0.153846,0.846154   | a good test for a rare illness |
            | 1,1,2     | 0,1,1       | 0,0.333333,0.666667 | priors that are only weights   |
            | 0.5,0.5   | 0,0         | none                | nothing explains it            |

    Scenario: each prior needs a likelihood
        Then the posterior of "0.5,0.5" after "1" should fail with "there must be a likelihood for each prior"
