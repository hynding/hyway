@lint
Feature: hyway's own lint rules
  The rules in tools/lint check conventions no published ESLint rule covers.

  Rule: no boolean parameters

    Scenario Outline: a boolean flag parameter is reported
      Given the file "getThing.ts" contains
        """
        <code>
        """
      When I lint it with "no boolean parameters"
      Then the problems should name "<parameter>"

      Examples:
        | code                                                                   | parameter |
        | export function getThing(isNew: boolean) { return isNew; }             | isNew     |
        | export const getThing = (isNew = false) => isNew;                      | isNew     |
        | export const getThing = (isNew?: boolean \| undefined) => isNew;        | isNew     |
        | export const getThing = (isNew: true \| false) => isNew;                | isNew     |
        | export const getThing = (isNew: boolean \| null) => isNew;              | isNew     |
        | export interface Thing { getThing(isNew: boolean): void }              | isNew     |
        | export declare function getThing(isNew: boolean): void;                | isNew     |
        | export abstract class Thing { abstract getThing(isNew: boolean): void } | isNew     |
        | export class Thing { constructor(private isNew: boolean) {} }          | isNew     |

    Scenario Outline: a parameter that is not a boolean flag is allowed
      Given the file "getThing.ts" contains
        """
        <code>
        """
      When I lint it with "no boolean parameters"
      Then there should be no problems

      Examples:
        | code                                                                              |
        | export const getThing = (count: number, name?: string) => name ?? count;          |
        | export const getThing = (value: boolean \| number) => value;                       |
        | export const getThing = (options: { isNew: boolean }) => options.isNew;           |
        | export class Thing { set isVisible(isVisible: boolean) { this.shown = isVisible; } shown = false; } |
        | export type GetThing = (isNew: boolean) => void;                                  |

  Rule: file name matches export

    Scenario Outline: a file named after one of its exports passes
      Given the file "<file>" contains
        """
        <code>
        """
      When I lint it with "file name matches export"
      Then there should be no problems

      Examples:
        | file               | code                                                                        |
        | getThing.ts        | export const getThing = () => 1;                                            |
        | getThing.ts        | export interface ThingOptions { size: number } export const getThing = () => 1; |
        | Thing.ts           | export interface Thing { size: number }                                     |
        | index.ts           | export * from "./getThing.js";                                              |

    Scenario: a file with no export named after it is reported
      Given the file "thing.ts" contains
        """
        export interface ThingOptions { size: number }
        export const getThing = () => 1;
        """
      When I lint it with "file name matches export"
      Then there should be 1 problem
      And the problems should name "ThingOptions.ts"

  Rule: one export per file

    Scenario: a second export is reported
      Given the file "getThing.ts" contains
        """
        export interface ThingOptions { size: number }
        export const getThing = () => 1;
        """
      When I lint it with "one export per file"
      Then there should be 1 problem
      And the problems should name "getThing"

    Scenario: overloads and one export pass
      Given the file "getThing.ts" contains
        """
        export function getThing(value: string): string;
        export function getThing(value: number): number;
        export function getThing(value: string | number) { return value; }
        """
      When I lint it with "one export per file"
      Then there should be no problems
