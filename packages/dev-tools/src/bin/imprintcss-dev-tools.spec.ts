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
import { afterEach, beforeEach, describe, it } from "mocha";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const run = (...args: string[]) => spawnSync(process.execPath, [ "src/bin/imprintcss-dev-tools.ts", ...args ], { encoding: "utf8" });

describe("imprintcss-dev-tools check", () => {
    it("exits with 0 for a documented stylesheet", () => {
        expect(run("check", "src/_fixtures/good/index.css").status).to.equal(0);
    });

    it("exits with 1, listing each problem, for the broken fixture", () => {
        const result = run("check", "src/_fixtures/broken/index.css");

        expect(result.status).to.equal(1);
        expect(result.stderr).to.include("src/_fixtures/broken/index.css:10  undocumented-custom-property  --imprint-undocumented-width has no doc comment");
        expect(result.stderr).to.include("unknown-type  --imprint-border-width has @type \"length\"");
        expect(result.stderr).to.include("type-mismatch  --imprint-background-color is @type color, but \"imprint-inversion\" is not a valid color");
        expect(result.stderr).to.include("duplicate-custom-property  --imprint-shaded-background-color is already defined at src/_fixtures/broken/index.css:24");
        expect(result.stderr).to.include("undefined-custom-property  background-color uses var(--imprint-semantic-background-color), which is never defined");
        expect(result.stderr).to.include("5 problem(s) found");
    });

    it("refuses to write collections from a stylesheet with problems", () => {
        const result = run("write-collections", "src/_fixtures/broken/index.css", "/dev/null");

        expect(result.status).to.equal(1);
        expect(result.stderr).to.include("cannot build the collections");
    });

    it("prints usage for an unknown command", () => {
        const result = run("unknown");

        expect(result.status).to.equal(2);
        expect(result.stderr).to.include("usage: imprintcss-dev-tools");
    });
});

describe("imprintcss-dev-tools collections", () => {
    const entry = "src/_fixtures/good/index.css";
    let contentDir: string;

    beforeEach(() => {
        contentDir = fs.mkdtempSync(path.join(os.tmpdir(), "imprint-content-"));
        fs.mkdirSync(path.join(contentDir, "docs"));
        fs.writeFileSync(path.join(contentDir, "docs", "theme.mdx"), "");
    });

    afterEach(() => {
        fs.rmSync(contentDir, { recursive: true, force: true });
    });

    it("writes collections that then pass the check", () => {
        expect(run("write-collections", entry, contentDir).status).to.equal(0);
        expect(fs.readdirSync(path.join(contentDir, "CssVars"))).to.include("imprint-border-color.json");
        expect(run("check-collections", entry, contentDir).status).to.equal(0);
    });

    it("fails the check, naming the file, when one is out of date", () => {
        run("write-collections", entry, contentDir);
        const file = path.join(contentDir, "CssVars", "imprint-border-color.json");
        fs.writeFileSync(file, "{}");

        const result = run("check-collections", entry, contentDir);

        expect(result.status).to.equal(1);
        expect(result.stderr).to.include(file);
        expect(result.stderr).to.include("1 file(s) out of date");
    });

    it("refuses to write collections from a stylesheet with problems", () => {
        const result = run("write-collections", "src/_fixtures/broken/index.css", contentDir);

        expect(result.status).to.equal(1);
        expect(fs.existsSync(path.join(contentDir, "CssVars"))).to.equal(false);
    });

    it("stops if the docs pages can't be found", () => {
        fs.rmSync(path.join(contentDir, "docs"), { recursive: true });

        const result = run("write-collections", entry, contentDir);

        expect(result.status).to.equal(1);
        expect(result.stderr).to.include("cannot find the docs pages");
    });
});
