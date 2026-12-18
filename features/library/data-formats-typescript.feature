@typescript
Feature: Data formats in TypeScript
    What TypeScript's types add to the YAML and JSON conversion: a type guard checks a parsed
    document's shape and narrows its type, and readonly values (frozen objects, `as const`
    literals) can be written as they are.

    Scenario: a type guard accepts a document of the expected shape
        When I read "a list of names" from the yaml:
            """
            - name: web
            - name: db
            """
        Then the parsed value should be:
            """
            [{"name":"web"},{"name":"db"}]
            """

    Scenario: a type guard rejects a document of another shape
        When I read "a list of names" from the yaml:
            """
            name: web
            """
        Then it should fail with "the yaml does not have the expected shape"

    Scenario: frozen values are written without being copied
        When I write the frozen json as yaml:
            """
            {"service":{"ports":[80,443]}}
            """
        Then the yaml should be:
            """
            service:
              ports:
                - 80
                - 443
            """
