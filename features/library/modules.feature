@typescript
Feature: Modules
    Every file of the core library is a module that can be loaded by itself.

    Scenario: a core module needs no browser and does nothing when it loads
        Then every module in "core" should load by itself
