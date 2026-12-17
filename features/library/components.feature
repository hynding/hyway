@typescript
Feature: Components

    A component is a custom element defined from a template and a state.
    Directives in the template (data-bind, data-value, data-click, data-when, data-show,
    data-for-each) bind elements to state keys, and render again when a key changes.

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><head></head><body></body></html>
        """

    Rule: data-bind shows a state key as text

        Scenario Outline: Each kind of value has its text
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            Then the element's "<selector>" should read '<text>'

            Examples:
                | selector  | text                   |
                | .name     | Ada                    |
                | .greeting | Hello, Ada             |
                | .tags     | maths, engines         |
                | .role     | {"title":"programmer"} |
                | .born     | 1815                   |
                | .admin    | true                   |
                | .papers   | 3                      |
                | .mark     | star                   |
                | .missing  |                        |
                | .unknown  |                        |

        Scenario: Setting a state key renders it again, with the computed values
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            And I set the element's "name" state to "Grace"
            Then the element's ".name" should read "Grace"
            And the element's ".greeting" should read "Hello, Grace"

        Scenario: A component's mounted step runs before the first render
            Given the "loader" component is defined
            When I add a "test-loader" element to the page
            Then the element's ".status" should read "loaded"

    Rule: data-value keeps a form field and a state key in step

        Scenario: The field starts with the state's value
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            Then the element's "input" should hold "Ada"
            And the element's "textarea" should hold "1815"

        Scenario: Typing in the field sets the state
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            And I type "Grace" into the element's "input"
            Then the element's ".name" should read "Grace"

    Rule: data-click calls a method with the state

        Scenario: Clicking calls the method
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            And I click the element's ".rename"
            Then the element's ".name" should read "Grace"

        Scenario: A data-click that names no method does nothing
            Given the "profile" component is defined
            When I add a "test-profile" element to the page
            And I click the element's ".no-method"
            Then the element's ".name" should read "Ada"

        Scenario: A removed element stops listening, and listens again when it returns
            Given the "toggle" component is defined
            When I add a "test-toggle" element to the page
            And I remove the element from the page
            And I click the element's ".toggle"
            And I add the element back to the page
            Then the element's ".panel" should be absent
            When I click the element's ".toggle"
            Then the element's ".panel" should be present

    Rule: data-when and data-show follow a state key's truthiness

        Scenario: A falsy key removes the data-when element and hides the data-show element
            Given the "toggle" component is defined
            When I add a "test-toggle" element to the page
            Then the element's ".panel" should be absent
            And the element's ".hint" should be hidden

        Scenario: A truthy key puts the data-when element back in its place and shows the data-show element
            Given the "toggle" component is defined
            When I add a "test-toggle" element to the page
            And I click the element's ".toggle"
            Then the element's ".before + .panel + .after" should be present
            And the element's ".hint" should be shown

    Rule: data-for-each repeats its children for every item

        Scenario: The list component repeats an item for each of its placeholder items
            Given the "list" component is defined
            When I add a "hyway-list" element to the page
            Then the texts of the element's "li" should be "Item 1, Item 2, Item 3, Item 4, Item 5"

        Scenario: Setting the list renders the new items
            Given the "list" component is defined
            When I add a "hyway-list" element to the page
            And I set the element's "items2" state to:
            """
            [{ "name": "Ada" }, { "name": "Grace" }]
            """
            Then the texts of the element's "li" should be "Ada, Grace"

        Scenario: A value that is not a list renders no items
            Given the "list" component is defined
            When I add a "hyway-list" element to the page
            And I set the element's "items2" state to:
            """
            "none"
            """
            Then the element's "li" should be absent

        Scenario: An iteration names its item, its list and its children
            Given the following HTML
            """
            <!DOCTYPE html><html><body><ul id="list" data-for-each="item in items"><li></li> <!-- note --></ul></body></html>
            """
            When I read the iteration of the "list" element
            Then the iteration should repeat 2 children as "item" over "items"

        Scenario: An iteration that does not read "<item> in <list>" fails
            Given the following HTML
            """
            <!DOCTYPE html><html><body><ul id="list" data-for-each="items"></ul></body></html>
            """
            When I read the iteration of the "list" element
            Then it should fail with the message: data-for-each must read "<item> in <list>", not "items"

    Rule: The box component wraps its children in a shadow root

        Scenario: The box renders a slot in its shadow root
            Given the "box" component is defined
            When I add a "hyway-box" element to the page
            Then the element's "[part=box] > slot" should be present

    Rule: Templates can be registered from files

        Scenario: A registered template defines a component under its file name
            Given the file "components/user-card.html" reads:
            """
            <template><template><h2 data-bind="title"></h2></template><script>window.cardLoaded = true;</script></template>
            """
            When I register the template file "components/user-card.html"
            And I define the "user-card" component from its registered template
            And I add a "user-card" element to the page
            Then the element's "h2" should read "Registered"
            And the page should have a script reading "window.cardLoaded = true;"

        Scenario: A registered template can take a local tag name
            Given the file "badge.html" reads:
            """
            <template id="badge"><h2 data-bind="title"></h2></template>
            """
            When I register the template file "badge.html" as "my-badge"
            And I define the "badge" component from its registered template
            And I add a "my-badge" element to the page
            Then the element's "h2" should read "Registered"

        Scenario: A file that cannot be loaded fails
            When I register the template file "missing.html"
            Then it should fail with Error: Failed to load template: Not Found

        Scenario: A file with no template fails
            Given the file "empty.html" reads:
            """
            <p>No template here</p>
            """
            When I register the template file "empty.html"
            Then it should fail with TypeError: empty.html has no template

        Scenario: A template name can be registered once
            Given the file "panel.html" reads:
            """
            <template><p></p></template>
            """
            When I register the template file "panel.html"
            And I register the template file "panel.html"
            Then it should fail with RangeError: Template with name panel already exists

        Scenario: A local name can be given to a template once
            Given the file "chip.html" reads:
            """
            <template><p></p></template>
            """
            When I register the template file "chip.html" as "first-chip"
            And I register the template file "chip.html" as "second-chip"
            Then it should fail with RangeError: Custom template with name chip already exists

        Scenario: A component with no template and nothing registered fails
            When I define the "nowhere" component from its registered template
            Then it should fail with RangeError: No template is registered as "nowhere"
