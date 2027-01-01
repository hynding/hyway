@algorithms
Feature: The algorithms page
  A page that shows the library's algorithms at work in small worlds, one step at a time. What is
  set is in the address, so that what someone sees can be sent on.

  Rule: every algorithm can be seen at work

    Scenario: each lab and each of its choices
      Given the algorithms page is open at ""
      Then every lab should draw each of its choices, from its first step to its last

    Scenario: the code behind a lab is a press away
      Given the algorithms page is open at ""
      Then every function that a lab names should be in the library, in both languages

    Scenario: an algorithm of the library has a lab
      Given the algorithms page is open at ""
      Then a lab should show every function of the library's folders "search, optimization, machine-learning, neural-networks, inference, reasoning, problem-solving" but these:
        | function                   | why                                           |
        | getAveragePathLength       | part of an anomaly score                      |
        | getFeatureCount            | says how much a model takes, and is no method |
        | getGiniImpurity            | part of a decision tree                       |
        | getLayerOutputs            | part of a dense network                       |
        | getLogisticProbabilities   | the chances behind a prediction               |
        | getNaiveBayesProbabilities | the chances behind a prediction               |
        | getNearestNeighbourIndices | part of a prediction by nearest neighbours    |
        | getNetworkCost             | says how good a network is                    |
        | getNetworkOutput           | the prediction of a network                   |
        | getPathLength              | part of an anomaly score                      |
        | getRandomForestVotes       | the votes behind a prediction                 |
        | getSupportVectorScore      | the number behind a prediction                |
        | getTourLength              | says how good a tour is                       |

  Rule: a lab is played, or gone through by hand

    Scenario: a lab starts at its end, and plays from its first step
      Given the algorithms page is open at "blocks"
      Then the lab should be "Make a plan"
      And the step should be "step 5 of 5"
      When I press "Play"
      Then there should be a button "Pause"
      And the steps should play to "step 5 of 5"
      And there should be a button "Play"

    Scenario: one step at a time
      Given the algorithms page is open at "blocks"
      When I press "Step back"
      And I press "Step back"
      Then the step should be "step 3 of 5"
      And the address should be "blocks?step=3"
      When I press "Step on"
      Then the step should be "step 4 of 5"

  Rule: what is set is in the address

    Scenario: a setting changes what is found
      Given the algorithms page is open at "colours"
      Then the finding "Can it be done" should be "yes"
      When I set "Colours" to "2"
      Then the finding "Can it be done" should be "no"
      And the address should be "colours?colours=2"
      When I press "Reset"
      Then the finding "Can it be done" should be "yes"
      And the address should be "colours"

    Scenario: an address opens what it says
      Given the algorithms page is open at "rules?method=backward&goal=is+a+zebra"
      Then the lab should be "Draw conclusions"
      And the setting "Method" should be "backward"
      And the setting "Is it so that it …" should be "is a zebra"

    Scenario: a setting that a method has no use for is not offered
      Given the algorithms page is open at "rules"
      Then there should be no setting "Is it so that it …"

    Scenario Outline: an address with something wrong in it opens what it can
      Given the algorithms page is open at "<address>"
      Then the lab should be "<lab>"
      And the address should be "<opened>"

      Examples:
        | address                      | lab                 | opened        |
        | nowhere                      | Find a way          | paths         |
        | sorting?count=7000           | Divide and conquer  | sorting       |
        | blocks?puzzle=none&step=9000 | Make a plan         | blocks        |

    Scenario: another lab
      Given the algorithms page is open at "blocks"
      When I choose the lab "Divide and conquer"
      Then the lab should be "Divide and conquer"
      And the address should be "sorting"

  Rule: a world can be changed by pressing it

    Scenario: a fact is taken away with the pointer
      Given the algorithms page is open at "rules"
      Then the finding "Known at first" should be "4"
      When I press the drawing at 60 across, 20 down
      Then the finding "Known at first" should be "3"

    Scenario: the same with the keys
      Given the algorithms page is open at "paths"
      Then the address should be "paths"
      When I press the keys "ArrowLeft, ArrowUp, Enter" on the drawing
      Then the address should be "paths?changed=155"

  Rule: it is as good on a small screen

    Scenario: on a phone
      Given the algorithms page is open at "paths"
      Then the page should fit its window at 360 wide
