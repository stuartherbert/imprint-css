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
import path from "node:path";
import pixelmatch from "pixelmatch";
import type { Browser, BrowserContext } from "playwright";
import { PNG } from "pngjs";
import { launchBrowser } from "../../bin/launch-browser.mjs";
import { FIXTURE_PAGES, readFixturePage } from "./fixturePages.ts";

interface Screen {
    name: string;
    width: number;
    touch: boolean;
}

const SCREENS: Screen[] = [
    { name: "a-t-phone-touch", width: 390, touch: true },
    { name: "a-d-phone-desktop", width: 390, touch: false },
    { name: "b-t-small-tablet-touch", width: 700, touch: true },
    { name: "b-d-small-desktop", width: 700, touch: false },
    { name: "c-t-tablet-touch", width: 800, touch: true },
    { name: "c-d-tablet-desktop", width: 800, touch: false },
    { name: "d-t-large-tablet-touch", width: 1100, touch: true },
    { name: "d-d-desktop", width: 1100, touch: false },
    { name: "e-t-large-touch", width: 1400, touch: true },
    { name: "e-d-large-desktop", width: 1400, touch: false },
    { name: "f-d-full-size-desktop", width: 1920, touch: false },
];

const APPROVED = "baseline/approved.css";

const BUILDS = [
    { name: "plain", file: "dist/fixtures.css" },
    { name: "optimized", file: "dist/fixtures.optimized.css" },
];

/**
 * defines a test for each fixture page on each screen, which fails if any
 * pixel changes between the approved CSS and either of the current builds
 *
 * each browser has its own spec file, so that mocha can run them at the same time
 */
export function defineScreenshotTests(browserName: string) {
    // shorthand
    const screenshotDir = path.join("dist/screenshots", browserName);
    const approvedCss = fs.readFileSync(APPROVED, "utf8");

    // a build that is identical to the approved CSS can't look any different
    const builds = BUILDS
        .map((build) => ({ name: build.name, css: fs.readFileSync(build.file, "utf8") }))
        .filter((build) => build.css !== approvedCss);

    describe("the fixture pages look the same as with the approved CSS, in " + browserName, function () {
        this.timeout(60000);

        let browser: Browser;

        before(async () => {
            fs.rmSync(screenshotDir, { recursive: true, force: true });
            fs.mkdirSync(screenshotDir, { recursive: true });
            browser = await launchBrowser(browserName);
        });

        after(async () => {
            await browser.close();
        });

        for (const screen of SCREENS) {
            describe("at " + screen.name, () => {
                let context: BrowserContext;

                before(async () => {
                    context = await browser.newContext({
                        viewport: { width: screen.width, height: 800 },
                        hasTouch: screen.touch,
                        deviceScaleFactor: 1,
                    });
                });

                after(async () => {
                    await context.close();
                });

                for (const pageName of FIXTURE_PAGES) {
                    it(pageName, async () => {
                        const approved = await takeScreenshot(context, screen, pageName, approvedCss);

                        for (const build of builds) {
                            const current = await takeScreenshot(context, screen, pageName, build.css);
                            const prefix = path.join(screenshotDir, screen.name + "-" + path.parse(pageName).name + "-" + build.name);
                            expectSameScreenshot(approved, current, prefix);
                        }
                    });
                }
            });
        }
    });
}

async function takeScreenshot(context: BrowserContext, screen: Screen, pageName: string, css: string): Promise<Buffer> {
    const page = await context.newPage();
    await page.setContent(readFixturePage(pageName));
    await page.addStyleTag({ content: css });

    // Chromium drops touch emulation during fullPage screenshots, so the viewport is made as tall as the page instead
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: screen.width, height });
    const screenshot = await page.screenshot({ animations: "disabled" });

    // correctness
    const hoverNone = await page.evaluate(() => matchMedia("(hover: none)").matches);
    expect(hoverNone, "touch emulation").to.equal(screen.touch);
    const rootFontSize = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--imprint-fontsize-root"));
    expect(rootFontSize, "the styles did not load").to.not.equal("");

    // all done
    await page.close();
    return screenshot;
}

/**
 * fails if any pixel differs, and saves both screenshots and a diff image
 */
function expectSameScreenshot(approvedPng: Buffer, currentPng: Buffer, prefix: string) {
    // special case: identical files have identical pixels
    if (approvedPng.equals(currentPng)) {
        return;
    }

    // shorthand
    const approved = PNG.sync.read(approvedPng);
    const current = PNG.sync.read(currentPng);
    const saveScreenshots = () => {
        fs.writeFileSync(prefix + "-approved.png", approvedPng);
        fs.writeFileSync(prefix + "-current.png", currentPng);
    };

    // special case: pages of different sizes can't be compared pixel by pixel
    if (approved.width !== current.width || approved.height !== current.height) {
        saveScreenshots();
        const sizes = approved.width + "x" + approved.height + " to " + current.width + "x" + current.height;
        expect.fail("the page has changed size, from " + sizes + "; see " + prefix + "-*.png");
    }

    // if we get here, the pages are the same size
    const diff = new PNG({ width: approved.width, height: approved.height });
    const differentPixels = pixelmatch(approved.data, current.data, diff.data, approved.width, approved.height, { threshold: 0 });
    if (differentPixels > 0) {
        saveScreenshots();
        fs.writeFileSync(prefix + "-diff.png", PNG.sync.write(diff));
        expect.fail(differentPixels + " pixels have changed; see " + prefix + "-*.png");
    }
}
