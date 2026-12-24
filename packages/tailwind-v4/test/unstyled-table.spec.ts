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

import { expect } from "chai";
import fs from "node:fs";
import type { Browser } from "playwright";
import { BROWSER_NAMES, launchBrowser } from "../bin/launch-browser.mjs";

const BUILDS = [ "dist/fixtures.css", "dist/fixtures.optimized.css" ];

const table = (id: string, attributes = "") => "<table id=\"" + id + "\" " + attributes + "><tbody><tr><td>cell</td></tr></tbody></table>";

const STYLED = {
    "a table with no class": table("t"),
    "a table with an empty class": table("t", "class=\"\""),
    "table-modern inside table-unstyled": "<div class=\"table-unstyled\">" + table("t", "class=\"table-modern\"") + "</div>",
    "a table inside table-modern": "<div class=\"table-modern\">" + table("t") + "</div>",
    "a table inside table-grid": "<div class=\"table-grid\">" + table("t") + "</div>",
    "a table with another class inside table-modern": "<div class=\"table-modern\">" + table("t", "class=\"other\"") + "</div>",
    "a table in a table-modern section inside table-unstyled": "<div class=\"table-unstyled\"><section class=\"table-modern\">" + table("t") + "</section></div>",
    "a table in a table-grid section inside table-unstyled": "<div class=\"table-unstyled\"><section class=\"table-grid\">" + table("t") + "</section></div>",
};

const UNSTYLED = {
    "table-unstyled": table("t", "class=\"table-unstyled\""),
    "a table with no class inside table-unstyled": "<div class=\"table-unstyled\"><section>" + table("t") + "</section></div>",
    "a table with an empty class inside table-unstyled": "<div class=\"table-unstyled\"><section>" + table("t", "class=\"\"") + "</section></div>",
    "table-unstyled inside table-modern": "<div class=\"table-modern\">" + table("t", "class=\"table-unstyled\"") + "</div>",
    "table-unstyled inside table-grid": "<div class=\"table-grid\">" + table("t", "class=\"table-unstyled\"") + "</div>",
    "a table in a table-unstyled section inside table-modern": "<div class=\"table-modern\"><section class=\"table-unstyled\">" + table("t") + "</section></div>",
    "a table in a table-unstyled section inside table-grid": "<div class=\"table-grid\"><section class=\"table-unstyled\">" + table("t") + "</section></div>",
};

for (const browserName of BROWSER_NAMES) {
    describe("table styling in " + browserName, function () {
        this.timeout(60000);

        let browser: Browser;

        before(async () => {
            browser = await launchBrowser(browserName);
        });

        after(async () => {
            await browser.close();
        });

        const borderTopOf = async (build: string, html: string) => {
            const page = await browser.newPage();
            await page.setContent("<!DOCTYPE html><style>" + fs.readFileSync(build, "utf8") + "</style>" + html);
            const width = await page.evaluate(() => getComputedStyle(document.querySelector("#t")!).borderTopWidth);
            await page.close();
            return width;
        };

        for (const build of BUILDS) {
            for (const [ name, html ] of Object.entries(STYLED)) {
                it("applies to " + name + " (" + build + ")", async () => {
                    expect(await borderTopOf(build, html)).to.equal("2px");
                });
            }

            for (const [ name, html ] of Object.entries(UNSTYLED)) {
                it("does not apply to " + name + " (" + build + ")", async () => {
                    expect(await borderTopOf(build, html)).to.equal("0px");
                });
            }
        }
    });
}
