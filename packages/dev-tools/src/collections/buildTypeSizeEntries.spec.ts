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
import { describe, it } from "mocha";
import { parseStylesheet } from "../stylesheet/loadStylesheet.ts";
import { buildSizingUnitSets } from "./buildSizingUnitSets.ts";
import { buildTypeSizeEntries } from "./buildTypeSizeEntries.ts";

const buildRoot = (canon: string) => parseStylesheet(`
@theme {
    /** @sizing rootPixels */
    --spacing-3rpx: 3px;
    --spacing-40rpx: 2.5rem;

    --text-3rpx: 3px;
    --text-40rpx: 2.5rem;

    /**
     * @typography canon
     * @purpose Hero title
     */
    ${canon}

    /**
     * @typography brevier
     * @purpose Captions
     */
    --text-brevier: 0.8125rem;
}
`, "sizes.css");

describe("buildTypeSizeEntries()", () => {
    it("describes each type size, in the order they are written", () => {
        const root = buildRoot("--text-canon: var(--spacing-40rpx);\n    --text-canon--line-height: 2.75rem;\n    --font-weight-canon: 700;");
        const entries = buildTypeSizeEntries(root, new Set([ "sizes" ]));

        expect([ ...entries.keys() ]).to.deep.equal([ "canon", "brevier" ]);
        expect(entries.get("canon")).to.deep.equal({
            name: "canon",
            purpose: "Hero title",
            order: 1,
            docsPage: "sizes",
            fontSize: "2.5rem",
            lineHeight: "2.75rem",
            fontWeight: "700",
            marginBottom: undefined,
            nestedMarginTop: undefined,
            themeVars: [
                { name: "--text-canon", value: "var(--spacing-40rpx)" },
                { name: "--text-canon--line-height", value: "2.75rem" },
                { name: "--font-weight-canon", value: "700" },
            ],
            usedByClasses: [],
            usedByElements: [],
        });
        expect(entries.get("brevier")?.order).to.equal(2);
    });

    it("rejects a type size with no font size", () => {
        const root = buildRoot("--font-weight-canon: 700;");
        expect(() => buildTypeSizeEntries(root, new Set())).to.throw("\"canon\" has no --text-canon");
    });
});

describe("buildSizingUnitSets()", () => {
    it("lists each size once, with its value", () => {
        const sets = buildSizingUnitSets(buildRoot("--text-canon: 1rem;"));

        expect([ ...sets ]).to.deep.equal([ [ "rootPixels", { "3rpx": "3px", "40rpx": "2.5rem" } ] ]);
    });
});
