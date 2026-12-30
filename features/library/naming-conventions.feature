@typescript @rust
Feature: Naming conventions

    Scenario Outline: A name is checked against each convention
        Then "<name>" should be <camel> camel cased, <pascal> pascal cased, <hyphenated> hyphenated and <upper> upper cased

        Examples:
            | name       | camel | pascal | hyphenated | upper |
            | userId     | yes   | no     | no         | no    |
            | UserId     | no    | yes    | no         | no    |
            | user-id    | no    | no     | yes        | no    |
            | USER_ID    | no    | no     | no         | yes   |
            | user id    | no    | no     | no         | no    |

    Scenario Outline: A name is converted to each convention
        Then "<name>" should convert to "<camel>", "<pascal>", "<hyphenated>" and "<upper>"

        Examples:
            | name        | camel      | pascal     | hyphenated  | upper       |
            | hello world | helloWorld | HelloWorld | hello-world | HELLO WORLD |
            | user-id     | userId     | UserId     | user-id     | USER-ID     |
            | userId      | userId     | UserId     | user-id     | USERID      |
            | UserId      | userId     | UserId     | user-id     | USERID      |
            | USER_ID     | userId     | UserId     | user-id     | USER_ID     |
