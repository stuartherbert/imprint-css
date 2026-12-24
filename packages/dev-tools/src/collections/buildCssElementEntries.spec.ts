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
import { before, describe, it } from "mocha";
import { checkStylesheet } from "../check/checkStylesheet.ts";
import { loadStylesheet } from "../stylesheet/loadStylesheet.ts";
import { compileClasses } from "../tailwind/compileClasses.ts";
import { buildCssClassEntries, findUtilityNames } from "./buildCssClassEntries.ts";
import { buildCssElementEntries } from "./buildCssElementEntries.ts";
import { buildCssVarEntries } from "./buildCssVarEntries.ts";
import { buildDeviceEntries } from "./buildDeviceEntries.ts";
import { buildTypeSizeEntries } from "./buildTypeSizeEntries.ts";
import { linkCollections, type Collections } from "./linkCollections.ts";

describe("buildCssElementEntries()", () => {
    const root = loadStylesheet("src/_fixtures/elements/index.css");
    const docsPages = new Set([ "index" ]);
    let collections: Collections;

    before(async () => {
        const compiled = await compileClasses(root, findUtilityNames(root));
        collections = {
            cssClasses: buildCssClassEntries(root, compiled, docsPages),
            cssElements: buildCssElementEntries(root, compiled, docsPages),
            cssVars: buildCssVarEntries(root, docsPages),
            devices: buildDeviceEntries(root, docsPages),
            typeSizes: buildTypeSizeEntries(root, docsPages),
        };
        linkCollections(collections);
    });

    it("uses a fixture that passes the checker", () => {
        const problems = checkStylesheet(root).filter((problem) => !problem.rule.startsWith("missing-"));
        expect(problems).to.deep.equal([]);
    });

    it("describes each element, with every rule that styles it", () => {
        expect([ ...collections.cssElements.keys() ]).to.deep.equal([ "h1", "code", "table" ]);
        expect(collections.cssElements.get("h1")).to.deep.equal({
            name: "h1",
            description: "Styles titles.",
            order: 1,
            docsPage: "index",
            onlyInside: "imprint-modern",
            rules: [
                {
                    css: ":where(.imprint-modern) h1 {\n    @apply imprint-block-canon;\n}",
                    expandedCss: ":where(.imprint-modern) h1 {\n    font-size: 2.5rem;\n}",
                },
                {
                    css: ":where(.imprint-modern) h1:nth-of-type(1) {\n    border-bottom: var(--imprint-line) solid;\n}",
                    expandedCss: undefined,
                },
            ],
            usesVars: [ "imprint-line" ],
            setsVars: [],
            appliesClasses: [ "imprint-block-family" ],
            usesTypeSizes: [ "canon" ],
        });
    });

    it("recognises the scope at either end of a selector", () => {
        expect(collections.cssElements.get("code")?.onlyInside).to.equal("imprint-modern");
    });

    it("has no scope for an element that is styled everywhere", () => {
        expect(collections.cssElements.get("table")?.onlyInside).to.equal(undefined);
    });

    it("links each element to its variables, classes and type sizes, on both sides", () => {
        expect(collections.cssVars.get("imprint-line")).to.deep.include({ usedByElements: [ "h1" ], setByElements: [ "table" ] });
        expect(collections.cssClasses.get("imprint-block-family")?.appliedByElements).to.deep.equal([ "h1" ]);
        expect(collections.typeSizes.get("canon")).to.deep.include({ usedByElements: [ "h1" ], usedByClasses: [ "p--leader" ] });
    });
});
