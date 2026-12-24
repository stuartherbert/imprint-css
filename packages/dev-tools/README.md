# Imprint CSS: development tools

`@imprintcss/dev-tools` is for people working on Imprint CSS. It checks the CSS in `packages/tailwind-v4`, generates some of it, and extracts the data that the docs site is built from.

You don't need it to use Imprint CSS on your own site, and it isn't published to npm.

## Requirements

Node.js 26 or later. The tools are written in TypeScript, and Node runs them directly: there is no build step.

## Commands

Run `npm install` in the root of the repo, and then use the command from any package's npm scripts:

| Command | What it does |
|---|---|
| `imprintcss-dev-tools check <entry.css>` | Checks a stylesheet, and every local file it imports: that everything is documented, that every CSS variable is defined, and that values are valid. |
| `imprintcss-dev-tools write-collections <entry.css> <content>` | Writes the docs site's data collections: one JSON file for each item, in a folder for each type. `<content>` is the docs site's `src/content` folder. Any other JSON file in those folders is deleted. |
| `imprintcss-dev-tools check-collections <entry.css> <content>` | Fails if those files aren't what `write-collections` would write. |
| `imprintcss-dev-tools generate-rpx <rpx.css>` | Writes the root pixel (`rpx`) sizes, as Tailwind theme variables. |
| `imprintcss-dev-tools check-rpx <rpx.css>` | Fails if that file isn't what `generate-rpx` would write. |

Each command exits with 0 if it succeeds, 1 if it finds a problem, and 2 if it is used incorrectly.

You will rarely need to run these yourself, as the npm scripts in `packages/tailwind-v4` do it for you. [Its README](../tailwind-v4/README.md) explains how to write doc comments, and lists every rule that `check` enforces.

## Changing the rpx sizes

The sizes are set by `DEFAULT_RPX_OPTIONS`, in `src/rpx/generateRpxCss.ts`. After changing them, run `npm run generate:rpx` in `packages/tailwind-v4`.

## Working on the tools

| Command | What it does |
|---|---|
| `npm test` | Checks the types, then runs the tests. |
| `npm run typecheck` | Checks the types only. |
| `npm run lint` | Runs ESLint. |

| Folder in `src/` | What it holds |
|---|---|
| `bin/` | the command line |
| `stylesheet/` | loading a stylesheet, along with the files it imports |
| `docs/` | reading doc comments, and working out what each one documents |
| `check/` | the rules that `check` enforces |
| `collections/` | the docs site's data collections, and their types |
| `vars/` | finding CSS variables, and resolving `var()` |
| `rpx/` | generating the root pixel sizes |
| `tailwind/` | asking Tailwind to compile our CSS, and the theme namespaces that the tools know about |
| `_fixtures/` | stylesheets used by the tests |

Tests sit next to the code they test, in `*.spec.ts` files.

Node runs the TypeScript by removing the types, so features that need compiling, such as `enum`, can't be used. `npm run typecheck` rejects them.
