@typescript
Feature: Index files

    generateIndexFiles writes an index file in every folder that re-exports its source files and folders.

    Background:
        Given a folder with the files
            | path                   |
            | math/add.ts            |
            | math/subtract.ts       |
            | math/data/table.json   |
            | readme.md              |
            | lonely/notes.txt       |

    Scenario: Each folder re-exports its source files and the subfolders that have an index
        When I generate the index files
        Then "math/index.ts" should read
            """
            export * from './add';
            export * from './subtract';
            """
        And "index.ts" should read
            """
            export * from './math';
            """
        And "math/data/index.ts" should not exist
        And "lonely/index.ts" should not exist

    Scenario: Export paths can keep an extension and include more file types
        When I generate the index files with the options
            | includeFileExtensionInExportPath | yes   |
            | exportExtension                  | .js   |
            | includeFileExtensions            | .json |
        Then "math/data/index.ts" should read
            """
            export * from './table.json';
            """
        And "math/index.ts" should read
            """
            export * from './add.js';
            export * from './data';
            export * from './subtract.js';
            """
