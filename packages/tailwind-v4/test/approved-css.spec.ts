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

const APPROVED = "baseline/approved.css";
const CURRENT = "dist/fixtures.css";

/** the first line names the Tailwind version, which changes even when the CSS doesn't */
const readLines = (file: string) => fs.readFileSync(file, "utf8").replace(/^\/\*! tailwindcss .*\n/, "").split("\n");

describe("the compiled CSS", () => {
    it("is the same as the approved CSS", () => {
        const approved = readLines(APPROVED);
        const current = readLines(CURRENT);

        const longest = Math.max(approved.length, current.length);
        const firstDifference = Array.from({ length: longest }, (_, index) => index).find((index) => approved[index] !== current[index]);
        if (firstDifference === undefined) {
            return;
        }

        expect.fail([
            "the compiled CSS has changed. The first difference is:",
            "    approved: " + (approved[firstDifference] ?? "(end of file)"),
            "    now:      " + (current[firstDifference] ?? "(end of file)"),
            "To see every change:  git diff --no-index " + APPROVED + " " + CURRENT,
            "To see how it looks:  npm run test:visual",
            "To approve it:        npm run approve",
        ].join("\n"));
    });
});
