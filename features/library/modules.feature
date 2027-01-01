@typescript
Feature: Modules
    Every file of the core and web libraries is a module that can be loaded by itself, as their paths in
    the package allow.

    Scenario Outline: a module needs no browser and does nothing when it loads
        Then every module in "<layer>" should load by itself

        Examples:
            | layer |
            | core  |
            | web   |
