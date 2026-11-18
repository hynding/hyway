Feature: Node Renderer

    Background:
        Given the following HTML
        """
        <!DOCTYPE html><html><head></head><body></body></html>
        """

    @JavaScript
    Scenario: Rendering text and nested children after a leading text child
        Given the following node template
        """
        ["p", "Hi ", ["b", "there"], 3, null, false]
        """
        When I render the node template
        Then the rendered HTML should be
        """
        <p>Hi <b>there</b>3</p>
        """

    @JavaScript
    Scenario: Rendering attributes, data, styles and child lists
        Given the following node template
        """
        ["ul", { "className": "list", "hidden": false, "disabled": true, "data": { "id": 7 }, "style": { "color": "red" } },
            [["li", "a"], ["li", "b"]]
        ]
        """
        When I render the node template
        Then the rendered HTML should be
        """
        <ul class="list" disabled="" data-id="7" style="color: red;"><li>a</li><li>b</li></ul>
        """

    @JavaScript
    Scenario: Rendering a list of nodes as a fragment
        Given the following node template
        """
        [["h1", "Title"], "text", ["hr"]]
        """
        When I render the node template
        Then the rendered HTML should be
        """
        <h1>Title</h1>text<hr>
        """

    @JavaScript
    Scenario: Rendering SVG elements in the SVG namespace
        Given the following node template
        """
        ["svg", { "viewBox": "0 0 10 10" },
            ["circle", { "cx": "5", "cy": "5", "r": "4" }],
            ["foreignObject", {}, ["p", "html in svg"]]
        ]
        """
        When I render the node template
        Then the rendered "circle" element should be in the SVG namespace
        And the rendered "p" element should be in the HTML namespace

    @JavaScript
    Scenario: Round-tripping a document through nodeToArray
        Given the following HTML
        """
        <!DOCTYPE html><html><head></head><body><nav aria-label="Main" data-user-id="5"><!-- comment --><a href="#">Home</a> <br>text</nav><svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle></svg></body></html>
        """
        When I convert the document body to a node template and render it
        Then the rendered HTML should match the original HTML without comments
        And the rendered "circle" element should be in the SVG namespace
