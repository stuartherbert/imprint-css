//
// Copyright (c) 2023-present Ganbaro Digital Ltd
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions
// are met:
//
//   * Re-distributions of source code must retain the above copyright
//     notice, this list of conditions and the following disclaimer.
//
//   * Redistributions in binary form must reproduce the above copyright
//     notice, this list of conditions and the following disclaimer in
//     the documentation and/or other materials provided with the
//     distribution.
//
//   * Neither the names of the copyright holders nor the names of his
//     contributors may be used to endorse or promote products derived
//     from this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS
// FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
// COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT,
// INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING,
// BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
// LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
// CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
// LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN
// ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
// POSSIBILITY OF SUCH DAMAGE.
//


import { collectClassDocs, collectDocs, findUtilityNames, loadStylesheet } from "@imprintcss/dev-tools";
import { expect } from "chai";
import fs from "node:fs";
import type { Browser } from "playwright";
import { launchBrowser } from "../bin/launch-browser.mjs";
import { compileCss } from "./compileCss.ts";
import { FIXTURE_PAGES, readFixturePage } from "./visual/fixturePages.ts";

const root = loadStylesheet("src/css/index.css");
const docs = collectDocs(root);
const classDocs = collectClassDocs(docs);

const html = FIXTURE_PAGES.map(readFixturePage).join("\n");
const classLists = [ ...html.matchAll(/ class="([^"]*)"/g) ].map(([ , classes ]) => classes.split(/\s+/));
const classNames = new Set(classLists.flat());

describe("the fixture pages", function () {
    this.timeout(60000);

    it("use every documented class", () => {
        const documented = [
            ...classDocs.filter((classDoc) => classDoc.kind !== "family" && classDoc.kind !== "utility").map((classDoc) => classDoc.name),
            ...findUtilityNames(root),
        ];

        expect(documented).to.not.be.empty;
        expect(documented.filter((name) => !classNames.has(name)), "classes missing from fixtures/").to.deep.equal([]);
    });

    it("use every modifier with its class", () => {
        const documented = classDocs.flatMap((classDoc) => classDoc.modifiers.map((modifier) => [ classDoc.name, modifier.name ]));
        const missing = documented.filter((names) => !classLists.some((classes) => names.every((name) => classes.includes(name))));

        expect(documented).to.not.be.empty;
        expect(missing, "modifiers missing from fixtures/").to.deep.equal([]);
    });

    it("use every screen prefix", () => {
        const prefixes = docs.entries.filter((entry) => entry.kind === "variant").map((entry) => entry.name + ":");
        const missing = prefixes.filter((prefix) => ![ ...classNames ].some((name) => name.startsWith(prefix)));

        expect(prefixes).to.not.be.empty;
        expect(missing, "screen prefixes missing from fixtures/").to.deep.equal([]);
    });

    describe("in chromium", () => {
        let browser: Browser;

        before(async () => {
            browser = await launchBrowser("chromium");
        });

        after(async () => {
            await browser.close();
        });

        /** every selector in the CSS, and whether it matches anything on the page */
        const matchSelectors = async (pageName: string, css: string) => {
            const page = await browser.newPage();
            await page.setContent(readFixturePage(pageName));
            await page.addStyleTag({ content: css });
            const matches = await page.evaluate(() => {
                const findSelectors = (rules: CSSRuleList): string[] => [ ...rules ].flatMap((rule) => [
                    ...(rule instanceof CSSStyleRule ? [ rule.selectorText ] : []),
                    ...(rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule ? findSelectors(rule.cssRules) : []),
                ]);
                // pseudo-elements never match, and the states only apply sometimes, so look for the element they belong to
                const findElement = (selector: string) => document.querySelector(selector
                    .replace(/(^|[\s,(])::[a-z-]+(\([^)]*\))?/g, "$1*")
                    .replace(/::[a-z-]+(\([^)]*\))?/g, "")
                    .replace(/:(hover|focus|active|visited)\b/g, ""));

                return [ ...document.styleSheets ]
                    .flatMap((sheet) => findSelectors(sheet.cssRules))
                    .map((selector) => ({ selector, isMatched: findElement(selector) !== null }));
            });
            await page.close();
            return matches;
        };

        it("have an element for every Imprint rule", async () => {
            // the optimized build has no nested rules, so each selector is complete
            const css = fs.readFileSync("dist/fixtures.optimized.css", "utf8");
            const tailwindOnlyCss = compileCss("@import \"tailwindcss\" source(none); @source \"./fixtures/*.html\";", [ "--optimize" ]);

            const tailwindMatches = await matchSelectors(FIXTURE_PAGES[0], tailwindOnlyCss);
            const matches = (await Promise.all(FIXTURE_PAGES.map((page) => matchSelectors(page, css)))).flat();

            const tailwindSelectors = new Set(tailwindMatches.map((match) => match.selector));
            const matchedSelectors = new Set(matches.filter((match) => match.isMatched).map((match) => match.selector));
            const imprintSelectors = new Set(matches.map((match) => match.selector).filter((selector) => !tailwindSelectors.has(selector)));

            expect(imprintSelectors.size).to.be.greaterThan(0);
            expect([ ...imprintSelectors ].filter((selector) => !matchedSelectors.has(selector)), "rules that no element in fixtures/ uses").to.deep.equal([]);
        });
    });
});
