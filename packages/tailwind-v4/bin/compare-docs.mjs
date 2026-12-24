#!/usr/bin/env node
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

// compares the pages of two builds of the docs site, and reports the ones that look different

import { fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALL_COLORS } from "@imprintcss/color-collections";
import { BROWSER_NAMES } from "./launch-browser.mjs";

const REPORT_DIR = "dist/docs-report";
const WORKER = path.join(import.meta.dirname, "compare-docs-worker.mjs");

const VIEWPORTS = [
    { name: "phone-touch", width: 390, touch: true },
    { name: "desktop", width: 1280, touch: false },
];

/** each worker runs a browser, and needs up to 3GB for the tallest pages; two cores are left for everything else */
const WORKER_MEMORY = 3 * 1024 ** 3;
const WORKER_COUNT = Math.max(1, Math.min(os.availableParallelism() - 2, Math.floor(os.totalmem() / WORKER_MEMORY)));

const [ beforeDir, afterDir ] = process.argv.slice(2);
if (beforeDir === undefined || afterDir === undefined) {
    console.error("usage: npm run compare-docs -- <folder of the build before> <folder of the build after>");
    process.exit(2);
}

/** each colour has a generated page, all with the same layout, so two are enough */
const EXAMPLE_COLORS = [ "imprint-blackgold", "imprint-primary" ];

/** generated pages, and very long ones that only repeat the swatches shown on other pages */
const SKIPPED_PAGES = new Set([
    ...Object.keys(ALL_COLORS).filter((name) => !EXAMPLE_COLORS.includes(name)),
    "all-colors",
    "all-colors-by-appearance",
    "wikipedia-collection",
].map((name) => path.join("colors", name + ".html")));

const findPages = (dir) => {
    const pages = fs.globSync("**/*.html", { cwd: dir, exclude: [ "reference/**" ] })
        .filter((page) => !SKIPPED_PAGES.has(page))
        .sort();
    if (pages.length === 0) {
        console.error("there are no pages in " + dir + "; is it a build of the docs site?");
        process.exit(2);
    }
    return pages;
};

const pagesBefore = findPages(beforeDir);
const pagesAfter = findPages(afterDir);
const pages = pagesAfter.filter((page) => pagesBefore.includes(page));
const addedPages = pagesAfter.filter((page) => !pagesBefore.includes(page));
const removedPages = pagesBefore.filter((page) => !pagesAfter.includes(page));

fs.rmSync(REPORT_DIR, { recursive: true, force: true });

// the largest pages go first, so that no worker is left finishing one on its own at the end
const pageSize = (page) => fs.statSync(path.join(afterDir, page)).size;
const pagesBySize = [ ...pages ].sort((a, b) => pageSize(b) - pageSize(a));
const queue = BROWSER_NAMES.flatMap((browserName) => pagesBySize.flatMap((page) => VIEWPORTS.map((viewport) => (
    { key: [ browserName, viewport.name, page ].join(" "), browserName, viewport, page }
))));

const results = [];

const runWorker = () => new Promise((resolve, reject) => {
    const worker = fork(WORKER, [ beforeDir, afterDir ]);
    const sendNext = () => worker.send(queue.shift() ?? "stop");

    worker.on("message", (result) => {
        results.push(result);
        sendNext();
    });
    worker.on("error", reject);
    worker.on("exit", (code, signal) => code === 0 ? resolve() : reject(new Error("a worker stopped early (" + (signal ?? "exit code " + code) + ")")));
    sendNext();
});

try {
    await Promise.all(Array.from({ length: WORKER_COUNT }, runWorker));
}
catch (error) {
    // the other workers stop when this process disconnects from them
    console.error("could not compare every page: " + error.message);
    process.exit(1);
}

// workers finish in any order, so put the results in a fixed one
const combos = BROWSER_NAMES.flatMap((browserName) => VIEWPORTS.map((viewport) => browserName + " " + viewport.name));
const position = (result) => combos.indexOf(result.browser + " " + result.viewport) * pages.length + pages.indexOf(result.page);
results.sort((a, b) => position(a) - position(b));

const table = [
    "| page | " + combos.join(" | ") + " |",
    "|---|" + combos.map(() => "---").join("|") + "|",
    ...pages.map((page) => "| " + page + " | " + combos.map((combo) => {
        const result = results.find((candidate) => candidate.key === combo + " " + page);
        return result.match ? "match" : result.detail;
    }).join(" | ") + " |"),
    ...addedPages.map((page) => "| " + page + " |" + " new |".repeat(combos.length)),
    ...removedPages.map((page) => "| " + page + " |" + " removed |".repeat(combos.length)),
];
fs.mkdirSync(REPORT_DIR, { recursive: true });
fs.writeFileSync(path.join(REPORT_DIR, "report.md"), table.join("\n") + "\n");
fs.writeFileSync(path.join(REPORT_DIR, "report.json"), JSON.stringify(results, null, 4) + "\n");

const changedPages = pages.filter((page) => results.some((result) => result.page === page && !result.match));
console.log(changedPages.length + " of " + pages.length + " pages look different");
changedPages.forEach((page) => console.log("  " + page));
if (addedPages.length + removedPages.length > 0) {
    console.log(addedPages.length + " new page(s) and " + removedPages.length + " removed page(s) were not compared");
}
console.log("report: " + path.join(REPORT_DIR, "report.md"));

const failures = results.filter((result) => result.failed);
if (failures.length > 0) {
    console.error("\n" + failures.length + " screenshot(s) could not be taken; see the report");
    process.exit(1);
}
