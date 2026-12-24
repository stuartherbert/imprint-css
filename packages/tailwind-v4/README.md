# Imprint CSS for Tailwind v4

All of Imprint CSS, written as Tailwind v4 CSS, with the docs data extracted from comments in the CSS itself. It covers:

- the components `callout`, `panel`, `alert` and `inner`, with their modifiers and variables
- all 15 typography styles and their utilities, `p`, and the headings `h1` to `h6`
- all the semantic variables, and the 9 semantic classes (`--imprint-default`, `--imprint-primary`, ...)
- the table styles: `table-modern` (also the default), `table-grid`, and the striped modifiers
- links (`a` and `imprint-link`), lists (`ul`, `ol`, `dl`, `imprint-ul` and `imprint-ol`), `imprint-prose`, `--shaded` and `--standout`
- the text elements (`ins`, `del`, `kbd`, `mark`, `abbr`, `time`, `var`, `blockquote`, and the `p--leader`, `p--abstract` and `p--keywords` paragraphs)
- code: `code`, `pre`, `samp`, `tt`, `imprint-code`, `imprint-pre` and `--shiki-numbered`
- the `block` component, `imprint-inline-*`, and the `text-overflow-*` utilities
- `imprint-article`, and the `imprint-spacing-*` and `imprint-nestedSpacingTop-*` utilities
- all six device groups (`a` to `f`), with their `-t` and `-d` variants, and their root font sizes
- the full rpx scale, and all 16 colour collections (2137 colours)

The CSS in `src/css/` is the source of truth. `@imprintcss/dev-tools` reads it to check the doc comments and to write the docs site's data collections. Nothing in the pipeline needs an LLM.

## Where things live

Each file in `src/css/` matches a page of the docs, with the same folder and name: the styles on the docs page `modern-typography/links` are in `modern-typography/links.css`. A custom property lives in the file for the feature it controls.

These don't follow from the docs:

| Looking for | It's in |
|---|---|
| the colours for links, code, borders and so on (`--imprint-semantic-*`) | `style-mods/context-styling.css`, together, as they are the values a semantic class can change |
| table striping | `style-mods/data-styling.css` |
| the default table, and what `table-unstyled` turns off | `tables/modern-table.css`, as the default shares `table-modern`'s rules |
| settings shared by all tables | `tables/index.css` |
| `kbd` | `modern-typography/preformatted-styles.css` |
| `text-overflow-*` | `modern-typography/text-flow.css` |
| `imprint-article` | `styling-the-page/article.css` |
| the border widths shared by blocks, panels and tables | `style-mods/block-styling.css` |

The styles for HTML elements in `modern-typography/` only apply inside an element with the class `imprint-modern`. Each selector starts with `:where(.imprint-modern)`, which adds no specificity, so that utilities and users' own styles still win. Classes that people choose to use, such as `imprint-link` and `imprint-prose`, work anywhere.

`index.css` only imports the other files. Their order matters: where two rules in a layer are equally specific, the later one wins.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Builds everything, then runs every test. This is the command for CI. It takes about a minute and a half. |
| `npm run test:approved` | Builds everything, then checks that the compiled CSS is the same as the approved CSS. It takes a few seconds. |
| `npm run test:visual` | Builds everything, then runs only the screenshot tests. |
| `npm run approve` | Saves the current CSS as the approved CSS. See "Tests" for when to use it. |
| `npm run check` | Fails if `sizing/root-pixels.css` or anything in `colors/` is stale, or if any doc comment is missing or wrong. |
| `npm run lint` | Runs ESLint on the scripts and tests. |
| `npm run build:fixtures` | Compiles the CSS that the pages in `fixtures/` use: `dist/fixtures.css`, and `dist/fixtures.optimized.css` with `--optimize`. |
| `npm run generate:rpx` | Regenerates `src/css/sizing/root-pixels.css`. |
| `npm run generate:colors` | Regenerates `src/css/colors/` from `@imprintcss/color-collections`. |
| `npm run compare-docs` | Shows which pages of the docs site look different after a change. See "Checking the docs site". Not part of `npm test`. |

The tests need Playwright's browsers: run `npx playwright install chromium firefox webkit` once (in CI, add `--with-deps`). On macOS, Firefox starts with a temporary home folder, as it can fail with "Could not find profile folder" when it uses the real one.

## Using it

Import Tailwind before Imprint, so that Tailwind declares the layer order first.

```css
@import "tailwindcss";
@import "@imprintcss/tailwind-v4";
```

The layer order is set by the first mention of each layer. If `@layer utilities` is mentioned before `base` (for example, by importing `tailwindcss/utilities.css` on its own), Imprint's base styles override Tailwind's utilities. Imprint's `index.css` declares `@layer theme, base, components, utilities;` to protect against this when Imprint is imported first.

Tailwind passes CSS nesting through as-is, and nested selectors without `&` (as in the `tables/` files) need Chrome 120, Safari 17.2 or Firefox 117. The `--optimize` build flattens nesting into `:is()` selectors, which work in every browser Tailwind v4 supports; ship that build.

## Doc comments

Only `/** ... */` comments are doc comments; plain `/* ... */` comments are ignored. Each tag must start on its own line. The first paragraph(s) before any tag are the description.

A doc comment documents the node that follows it:

| Followed by | Documents | Required |
|---|---|---|
| a custom property in `:root` | that property | description, `@type` |
| `@utility name-*` | that utility | description |
| `@custom-variant name (@media ...)` | that device group | `@targets` |

A doc comment with a *group tag* documents every following sibling, up to the next doc comment:

| Group tag | Used in | Documents | Also required |
|---|---|---|---|
| `@component name` | `@layer components` | rules targeting `.imprint-name` | description; a `@modifier` for each `.--modifier` used |
| `@elements name` | `@layer components` | element rules, e.g. `h1` | description |
| `@typography name` | `@theme` | `--text-name`, `--text-name--line-height`, `--font-weight-name`, `--imprint-margin-bottom-name`, `--imprint-nested-margin-top-name` | `@purpose` |
| `@sizing name` | `@theme` | `--spacing-*`, `--text-*`, `--leading-*`, `--radius-*` | |
| `@colors name` | `@theme` | `--color-*` | |
| `@semantic name` | `@layer utilities` | the `.--imprint-name` rule | description; custom properties only |
| `@semantic-fallbacks` | `@layer utilities` | one `:where(...)` rule listing every semantic class | description |

Other tags:

- `@modifier --name description` and `@example` (keeps its line breaks), on components.
- `@class name description`, for any other class. Put it on the doc comment that covers the class's rule. If a class has no rule of its own, such as `imprint-modern`, put it in a doc comment by itself, in the CSS file for the class's docs page.
- `@element name description`, for each HTML element that a rule styles, on the doc comment that covers the rule.

`@type` is one of: `color`, `font-family`, `line-style`, `size`, `group`, `integer`.

Document a custom property where it is defined: in `@theme`, or a top-level rule whose selectors include `:root`. Setting it anywhere else (inside `@variant`, `@media`, or a component rule) is an override, and needs no doc comment.

## What `check` enforces

| Rule | Fails when |
|---|---|
| `undocumented-custom-property` / `-rule` / `-utility` / `-custom-variant` | something has no doc comment |
| `missing-type`, `unknown-type` | a custom property's `@type` is missing, or not in the list |
| `type-mismatch` | a value, with `var()` resolved, is not valid for its `@type` |
| `invalid-value` | an ordinary property's value, with `var()` resolved, is not valid CSS |
| `duplicate-custom-property` | a property is defined twice, or set twice in the same context |
| `undefined-custom-property` | `var(--x)` is used (without a fallback) but `--x` is never defined |
| `override-without-definition` | a property is overridden but never defined |
| `undocumented-modifier`, `unused-modifier` | a component's `@modifier` tags don't match its selectors |
| `undocumented-class` | a selector uses a class that no `@component`, `@modifier`, `@semantic`, `@utility` or `@class` describes |
| `duplicate-class`, `unknown-class` | a class is described twice, or a `@class` tag is for a class that no selector uses |
| `undocumented-element`, `duplicate-element`, `unknown-element` | a rule styles an HTML element with no `@element` tag, an element is described twice, or an `@element` tag is for an element with no style |
| `component-selector` | a `@component` covers a rule that doesn't target its class |
| `missing-description`, `missing-targets`, `missing-purpose`, `missing-font-size` | a required tag or description is missing |
| `unexpected-in-group`, `inconsistent-sizing` | a group contains something it can't document |
| `orphan-doc-comment`, `conflicting-group-tags`, `tag-not-on-own-line` | the doc comment itself is malformed |
| `semantic-selector` | a `@semantic` covers a rule that doesn't target its class |
| `missing-semantic-fallbacks`, `unknown-semantic`, `unneeded-semantic-fallbacks` | the `@semantic-fallbacks` rule doesn't list exactly the semantic classes that need it |

`--tw-*` properties belong to Tailwind, and are not checked. Values using syntax that `css-tree` cannot validate yet (relative colours, such as `rgb(from ... r g b / 0.2)`) are not checked either.

## Semantic classes

The default semantic class shares its rule with `:root` (`:root, .--imprint-default`), so each semantic value is written, and documented, once.

Every other semantic class sets only the values it changes. The rest come from the `@semantic-fallbacks` rule, which uses `:where()` so that it has no specificity: a semantic class's own value always wins, whatever the order of the rules. Its `var()` references are resolved on the themed element, so `--imprint-semantic-border-outer-color: var(--imprint-semantic-heading-background-color)` picks up each semantic class's heading colour. `check` fails if a semantic class is missing from the fallbacks rule.

## rpx

The sizes are `1rpx` to `40rpx`, then multiples of 2, 3 and 5 up to `1920rpx`. The gaps are deliberate: they keep editors' autocomplete lists manageable. Users add any other size with `@theme`.

`src/css/sizing/root-pixels.css` is generated, and checked in so that it can be reviewed. Don't edit it: `check` fails if it differs from what `generate:rpx` would write. Tailwind only outputs the theme variables a page actually uses, so the size of the file doesn't matter.

## Colours

Everything in `src/css/colors/` is generated by `bin/generate-colors.mjs` from `@imprintcss/color-collections`: one file per collection, named after its page in the docs, and an `index.css` that imports them. A new collection needs a file name adding to `FILES` in the script. The files are checked in and checked for staleness in the same way as `root-pixels.css`. The generator fails if the collections don't flatten to exactly the colours in `ALL_COLORS`, the list v3 gives Tailwind.

v3 added these colours with `theme.extend.colors`, so a colour such as `indigo` replaced Tailwind's own `indigo` palette, and `bg-indigo-500` did not exist. In v4, Tailwind's palette is kept alongside them.

## v3 bugs

`V3-BUGS.md`, in the root of the repo, lists every v3 bug found while porting. `V4-CHANGES.md`, next to it, lists every difference that someone upgrading from v3 will notice. Where fixing a bug doesn't change what renders, the port fixes it. Where it would, the port keeps v3's rendering, written as valid CSS, so that the port could be tested by comparing it with v3; these are marked **Preserved**, and each one needs a decision.

## Tests

`baseline/approved.css` is the compiled CSS for the pages in `fixtures/`, as it was when it was last approved. The tests compare the current CSS with it, so they show what has *changed*, not whether it is *right*.

| Test | Fails when |
|---|---|
| `approved-css.spec.ts` | any line of the compiled CSS has changed, even if you can't see it on a page, such as a hover style |
| `visual/*.spec.ts` | any pixel of a fixture page has changed, in Chromium, Firefox or WebKit |
| `fixture-coverage.spec.ts` | a documented class, modifier or screen prefix isn't used in `fixtures/`, or an Imprint rule doesn't match anything there |
| `imprint-modern.spec.ts` | HTML elements are styled outside `imprint-modern`, or aren't inside it |
| `unstyled-table.spec.ts` | `table-unstyled` doesn't turn off the table styling where it should, or does where it shouldn't |

### When you change the CSS

1. Run `npm run test:approved`. It shows the first line that changed, and the command that shows the rest.
2. Run `npm run test:visual`. For each page that looks different, it saves the approved, current and diff images in `dist/screenshots/`.
3. If the changes are what you meant, run `npm run approve`, and commit `baseline/approved.css` along with your change. Its diff then shows exactly what the commit did.

Do the same when you upgrade Tailwind, or add something to `fixtures/`.

### The fixture pages

`fixtures/` has one page for each section of the docs. When you add a class, add it to the page for its section. Keep each page under 32,000px tall on a phone, as browsers can't take taller screenshots.

Each page is tested at eleven sizes: with and without touch for each of the device groups `a` to `e`, and without touch for `f`, which has no `-t` group. The approved and current CSS are both rendered in the same browser on the same machine, so there are no saved screenshots to go out of date when a browser or font changes.

The screenshot tests make the viewport as tall as the page, instead of taking a `fullPage` screenshot: Chromium drops touch emulation (`hover: none`) while taking a `fullPage` screenshot, which switches the page to the desktop root font sizes.

## Checking the docs site

The fixture pages only test what somebody thought to put on them. Before you approve a Tailwind upgrade, or a change that affects a lot of pages, compare the docs site before and after it:

1. Before the change, run `npm run build` in `packages/docs`, and copy `packages/docs/dist` somewhere outside the repo.
2. Make the change, and run `npm run update-css` and `npm run build` in `packages/docs`.
3. In this folder, run `npm run compare-docs -- <the copy> ../docs/dist`.

It compares each page in Chromium, Firefox and WebKit, as a touch phone (390px) and a desktop (1280px), and lists the ones that look different. It takes a few minutes, and uses most of the machine's cores. It skips the reference section, all but two of the pages for single colours, and the three longest colour pages, which only repeat swatches shown elsewhere.

`dist/docs-report/report.md` has the result for every page. The images of each page that changed are next to it, in bands of 8000px: `-before-1.png`, `-after-1.png` and `-diff-1.png`, and so on. There is no diff image for a page that changed height.
