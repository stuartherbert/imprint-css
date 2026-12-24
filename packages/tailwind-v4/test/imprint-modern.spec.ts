//
// Copyright (c) 2026-present Ganbaro Digital Ltd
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

import { expect } from "chai";
import fs from "node:fs";
import type { Browser } from "playwright";
import { BROWSER_NAMES, launchBrowser } from "../bin/launch-browser.mjs";
import { compileCss } from "./compileCss.ts";

const BUILDS = [ "dist/fixtures.css", "dist/fixtures.optimized.css" ];

const ELEMENTS: Record<string, string> = {
    h1: "<h1>text</h1>",
    h2: "<h2>text</h2>",
    h3: "<h3>text</h3>",
    h4: "<h4>text</h4>",
    h5: "<h5>text</h5>",
    h6: "<h6>text</h6>",
    p: "<p>text</p>",
    "p--leader": "<p class=\"p--leader\">text</p>",
    "p--abstract": "<p class=\"p--abstract\">text</p>",
    "p--keywords": "<p class=\"p--keywords\">text</p>",
    a: "<a href=\"#x\">text</a>",
    ul: "<ul><li>text</li></ul>",
    ol: "<ol><li>text</li></ol>",
    dl: "<dl><dt>text</dt><dd>text</dd></dl>",
    blockquote: "<blockquote><p>text</p></blockquote>",
    code: "<code>text</code>",
    pre: "<pre>text</pre>",
    samp: "<samp>text</samp>",
    tt: "<tt>text</tt>",
    kbd: "<kbd>text</kbd>",
    del: "<del>text</del>",
    mark: "<mark>text</mark>",
    abbr: "<abbr title=\"x\">text</abbr>",
    time: "<time>text</time>",
    var: "<var>text</var>",
};

// `del` already has a line through it in every browser, so turning the typography on doesn't change it
const SAME_WHEN_ON = [ "del" ];

/**
 * classes that people choose to use, which work the same inside and outside
 *
 * the empty paragraphs are there for `li:has(p)`; their own styles are not compared, as `imprint-modern` changes them
 */
const EXPLICIT_CLASSES: Record<string, string> = {
    "imprint-ul": "<ul class=\"imprint-ul\"><li>text</li><li><p></p></li></ul>",
    "imprint-ol": "<ol class=\"imprint-ol\"><li>text</li><li><p></p></li><li><ol class=\"imprint-ol\"><li>text</li></ol></li></ol>",
    "imprint-link": "<span class=\"imprint-link\">text</span>",
    "imprint-pre": "<div class=\"imprint-pre\">text</div>",
    "imprint-code": "<span class=\"imprint-code\">text</span>",
    "imprint-prose": "<div class=\"imprint-prose\"><div>text</div><div>text</div></div>",
    "imprint-panel": "<div class=\"imprint-panel imprint-alert\"><div class=\"imprint-inner\"><div>text</div><div>text</div></div></div>",
    table: "<table><thead><tr><th>text</th></tr></thead><tbody><tr><td>text</td></tr></tbody></table>",
};

const tailwindOnlyCss = compileCss("@import \"tailwindcss\" source(none);");

// Tailwind only outputs a utility, such as `imprint-ul`, if it is asked for
const explicitClassesSource = "@import \"tailwindcss\" source(none); @import \"@imprintcss/tailwind-v4\"; @source inline(\"" + Object.keys(EXPLICIT_CLASSES).join(" ") + "\");";
const EXPLICIT_CLASSES_CSS: Record<string, string> = {
    "plain build": compileCss(explicitClassesSource),
    "optimized build": compileCss(explicitClassesSource, [ "--optimize" ]),
};

for (const browserName of BROWSER_NAMES) {
    describe("imprint-modern in " + browserName, function () {
        this.timeout(60000);

        let browser: Browser;

        before(async () => {
            browser = await launchBrowser(browserName);
        });

        after(async () => {
            await browser.close();
        });

        /** every computed style of the element, and of the elements inside it */
        const stylesOf = async (css: string, className: string, elements = ELEMENTS) => {
            const page = await browser.newPage();
            const body = Object.entries(elements).map(([ name, html ]) => "<div class=\"" + className + "\" id=\"" + name + "\">" + html + "</div>").join("");
            await page.setContent("<!DOCTYPE html><style>" + css + "</style><body>" + body);
            const styles = await page.evaluate(() => Object.fromEntries([ ...document.querySelectorAll("body > div") ].map((div) => [
                div.id,
                [ ...div.querySelectorAll("*:not(p:empty)") ].map((element) => {
                    const style = getComputedStyle(element);
                    return [ ...style ].filter((property) => !property.startsWith("--")).map((property) => property + ": " + style.getPropertyValue(property)).join("\n");
                }).join("\n\n"),
            ])));
            await page.close();
            return styles;
        };

        for (const build of BUILDS) {
            it("leaves elements outside it as Tailwind has them (" + build + ")", async () => {
                const css = fs.readFileSync(build, "utf8");
                const [ withImprint, tailwindOnly ] = [ await stylesOf(css, ""), await stylesOf(tailwindOnlyCss, "") ];

                for (const name of Object.keys(ELEMENTS)) {
                    expect(withImprint[name], name).to.equal(tailwindOnly[name]);
                }
            });

            it("styles elements directly inside it (" + build + ")", async () => {
                const css = fs.readFileSync(build, "utf8");
                const [ on, off ] = [ await stylesOf(css, "imprint-modern"), await stylesOf(css, "") ];

                const unchanged = Object.keys(ELEMENTS).filter((name) => on[name] === off[name]);
                expect(unchanged).to.deep.equal(SAME_WHEN_ON);
            });
        }

        for (const [ name, css ] of Object.entries(EXPLICIT_CLASSES_CSS)) {
            it("isn't needed for classes that people choose to use (" + name + ")", async () => {
                const plain = Object.fromEntries(Object.entries(EXPLICIT_CLASSES).map(([ className, html ]) => [ className, html.replace(/ class="[^"]*"/g, "") ]));
                const on = await stylesOf(css, "imprint-modern", EXPLICIT_CLASSES);
                const off = await stylesOf(css, "", EXPLICIT_CLASSES);
                const unstyled = await stylesOf(tailwindOnlyCss, "", plain);

                for (const className of Object.keys(EXPLICIT_CLASSES)) {
                    expect(off[className], className).to.equal(on[className]);
                    expect(off[className], className + " has no styles").to.not.equal(unstyled[className]);
                }
            });
        }
    });
}
