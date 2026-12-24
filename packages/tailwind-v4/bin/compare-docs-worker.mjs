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


// compares docs pages for compare-docs.mjs, which starts several of these processes and sends each one a page at a time

import fs from "node:fs";
import path from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { launchBrowser } from "./launch-browser.mjs";

const REPORT_DIR = "dist/docs-report";
const ORIGIN = "http://imprint-docs.test";

/** the two builds to compare */
const [ before, after ] = process.argv.slice(2);
const BUILD_DIRS = { before, after };

const CONTENT_TYPES = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
};

const serve = (buildDir) => async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) {
        return route.abort();
    }

    const file = path.join(buildDir, decodeURIComponent(url.pathname));
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
        return route.fulfill({ status: 404, body: "" });
    }
    return route.fulfill({ contentType: CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file) });
};

/** browsers cannot take a screenshot taller than 32767px, so long content is captured in bands */
const BAND_HEIGHT = 8000;

/**
 * screenshots the whole page, as a list of bands from top to bottom
 */
const screenshotPage = async (context, page) => {
    const tab = await context.newPage();
    await tab.goto(ORIGIN + "/" + page, { waitUntil: "load" });
    await tab.evaluate(() => document.fonts.ready);

    // Chromium drops touch emulation during fullPage screenshots, so the viewport is made as tall as the page instead
    const pageHeight = await tab.evaluate(() => document.documentElement.scrollHeight);
    await tab.setViewportSize({ width: tab.viewportSize().width, height: pageHeight });

    const box = await tab.evaluate(() => ({
        x: 0,
        y: 0,
        width: document.documentElement.clientWidth,
        height: document.documentElement.scrollHeight,
    }));

    const bands = [];
    for (let top = 0; top < box.height; top += BAND_HEIGHT) {
        const clip = { x: box.x, y: box.y + top, width: box.width, height: Math.min(BAND_HEIGHT, box.height - top) };
        try {
            const png = await tab.screenshot({ clip, animations: "disabled" });
            bands.push({ png, image: PNG.sync.read(png) });
        }
        catch (error) {
            const page = await tab.evaluate(() => [ document.documentElement.scrollWidth, document.documentElement.scrollHeight, window.scrollY ]);
            throw new Error(error.message.split("\n")[0] + " clip=" + JSON.stringify(clip) + " page=" + JSON.stringify(page), { cause: error });
        }
    }
    await tab.close();
    return { box, bands };
};

const comparePages = (before, after) => {
    if (before.box.width !== after.box.width || before.box.height !== after.box.height) {
        return { match: false, detail: "size " + before.box.width + "x" + before.box.height + " -> " + after.box.width + "x" + after.box.height, diffs: [] };
    }

    let differentPixels = 0;
    const diffs = before.bands.map(({ image: band }, index) => {
        const other = after.bands[index].image;
        const diff = new PNG({ width: band.width, height: band.height });
        const count = pixelmatch(band.data, other.data, diff.data, band.width, band.height, { threshold: 0 });
        differentPixels += count;
        return count === 0 ? undefined : diff;
    });

    const percent = (100 * differentPixels / (before.box.width * before.box.height)).toFixed(2);
    return { match: differentPixels === 0, detail: differentPixels === 0 ? "" : percent + "% of pixels differ", diffs };
};

let current;

/**
 * returns the contexts for both builds, given a browser and viewport, closing the previous browser when the browser changes
 */
const contextsFor = async (browserName, viewport) => {
    if (current?.browserName !== browserName) {
        await current?.browser.close();
        current = { browserName, browser: await launchBrowser(browserName), contexts: {} };
    }

    if (current.contexts[viewport.name] === undefined) {
        const contexts = {};
        for (const build of [ "before", "after" ]) {
            contexts[build] = await current.browser.newContext({
                viewport: { width: viewport.width, height: 800 },
                hasTouch: viewport.touch,
                deviceScaleFactor: 1,
            });
            await contexts[build].route("**/*", serve(BUILD_DIRS[build]));
        }
        current.contexts[viewport.name] = contexts;
    }

    return current.contexts[viewport.name];
};

const runTask = async ({ key, browserName, viewport, page }) => {
    const contexts = await contextsFor(browserName, viewport);
    const result = { key, browser: browserName, viewport: viewport.name, page };

    let before, after;
    try {
        before = await screenshotPage(contexts.before, page);
        after = await screenshotPage(contexts.after, page);
    }
    catch (error) {
        return { ...result, match: false, failed: true, detail: "error: " + error.message.split("\n")[0] };
    }
    const { match, detail, diffs } = comparePages(before, after);

    if (!match) {
        const prefix = path.join(REPORT_DIR, browserName, viewport.name, page.replace(/\.html$/, ""));
        fs.mkdirSync(path.dirname(prefix), { recursive: true });
        before.bands.forEach(({ png }, index) => fs.writeFileSync(prefix + "-before-" + (index + 1) + ".png", png));
        after.bands.forEach(({ png }, index) => fs.writeFileSync(prefix + "-after-" + (index + 1) + ".png", png));
        diffs.forEach((diff, index) => {
            if (diff !== undefined) {
                fs.writeFileSync(prefix + "-diff-" + (index + 1) + ".png", PNG.sync.write(diff));
            }
        });
    }
    return { ...result, match, detail };
};

// the main process has gone, so there is nobody to report to
process.on("disconnect", () => process.exit(1));

process.on("message", async (task) => {
    if (task === "stop") {
        await current?.browser.close();
        process.exit(0);
    }
    process.send(await runTask(task));
});
