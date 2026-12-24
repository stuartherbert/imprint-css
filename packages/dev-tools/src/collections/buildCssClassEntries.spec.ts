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
import { before, describe, it } from "mocha";
import { checkStylesheet } from "../check/checkStylesheet.ts";
import { loadStylesheet } from "../stylesheet/loadStylesheet.ts";
import { compileClasses } from "../tailwind/compileClasses.ts";
import { buildCssClassEntries, findUtilityNames } from "./buildCssClassEntries.ts";
import { buildCssVarEntries } from "./buildCssVarEntries.ts";
import type { CssClassEntry } from "./CssClassEntry.type.ts";
import { buildTypeSizeEntries } from "./buildTypeSizeEntries.ts";
import { linkCollections } from "./linkCollections.ts";

describe("buildCssClassEntries()", () => {
    const root = loadStylesheet("src/_fixtures/classes/index.css");
    const docsPages = new Set([ "blocks/panel" ]);
    let entries: Map<string, CssClassEntry>;

    before(async () => {
        const compiled = await compileClasses(root, findUtilityNames(root));
        entries = buildCssClassEntries(root, compiled, docsPages);
    });

    it("uses a fixture that passes the checker", () => {
        const problems = checkStylesheet(root).filter((problem) => !problem.rule.startsWith("missing-"));
        expect(problems).to.deep.equal([]);
    });

    it("describes every class, keyed by its ID", () => {
        expect([ ...entries.keys() ]).to.have.members([
            "imprint-panel",
            "--shadow",
            "imprint-block-family",
            "imprint-modern",
            "p--intro",
            "p--leader",
            "last-row",
        ]);
        expect(entries.get("imprint-panel")).to.include({
            name: "imprint-panel",
            kind: "component",
            description: "adds a border",
            order: 1,
            docsPage: "blocks/panel",
        });
        expect(entries.get("imprint-panel")?.modifiers).to.deep.equal([ { name: "--subtle", description: "uses a thinner border" } ]);
        expect(entries.get("imprint-panel")?.examples).to.deep.equal([ "<div class=\"imprint-panel\"></div>" ]);
        expect(entries.get("--shadow")).to.include({ kind: "style", description: "adds a drop shadow", order: 2 });
        expect(entries.get("p--leader")?.docsPage).to.equal(undefined);
    });

    it("numbers the classes in the order they are written, whether or not they are inside an @layer", () => {
        const names = [ ...entries.values() ].filter((entry) => entry.docsPage === undefined).map((entry) => [ entry.name, entry.order ]);

        expect(names).to.deep.equal([ [ "p--intro", 1 ], [ "imprint-block-*", 2 ], [ "imprint-modern", 3 ], [ "p--leader", 4 ], [ "last-row", 5 ] ]);
    });

    it("gives each rule's CSS as it is written, without comments, and with @apply replaced", () => {
        const [ rule, subtleRule ] = entries.get("imprint-panel")!.rules;

        expect(rule.css).to.equal([
            ".imprint-panel {",
            "    @apply p-4 imprint-block-canon;",
            "    border: var(--imprint-panel-width) solid;",
            "}",
        ].join("\n"));
        expect(rule.expandedCss).to.equal([
            ".imprint-panel {",
            "    padding: 1rem;",
            "    font-size: 2.5rem;",
            "    border: var(--imprint-panel-width) solid;",
            "}",
        ].join("\n"));
        expect(subtleRule.expandedCss).to.equal(undefined);
    });

    it("leaves Tailwind's internal variables out of the expanded CSS", () => {
        expect(entries.get("--shadow")!.rules[0].expandedCss).to.equal([
            ".--shadow {",
            "    box-shadow: 0 1px 3px 0 var(--imprint-panel-width), 0 1px 2px -1px var(--imprint-panel-width);",
            "}",
        ].join("\n"));
    });

    it("lists the classes in a family, one for each type size", () => {
        const family = entries.get("imprint-block-family")!;

        expect(family).to.include({ name: "imprint-block-*", kind: "family" });
        expect(family.members).to.deep.equal([
            { name: "imprint-block-canon", css: ".imprint-block-canon {\n    font-size: 2.5rem;\n}" },
            { name: "imprint-block-brevier", css: ".imprint-block-brevier {\n    font-size: 0.8125rem;\n}" },
        ]);
    });

    it("notes when a class only works inside another", () => {
        expect(entries.get("p--leader")?.onlyInside).to.equal("imprint-modern");
        expect(entries.get("imprint-panel")?.onlyInside).to.equal(undefined);
    });

    it("gives no rules to a class that only limits where others apply", () => {
        expect(entries.get("imprint-modern")?.rules).to.deep.equal([]);
    });

    it("only lists a repeated rule once", () => {
        expect(entries.get("last-row")?.rules).to.deep.equal([ { css: "tr.last-row {\n    color: blue;\n}", expandedCss: undefined } ]);
    });

    it("links classes to the classes they apply, and to the variables they use and set", () => {
        const varEntries = buildCssVarEntries(root, docsPages);
        linkCollections({
            cssClasses: entries,
            cssElements: new Map(),
            cssVars: varEntries,
            devices: new Map(),
            typeSizes: buildTypeSizeEntries(root, new Set()),
        });

        expect(entries.get("imprint-panel")).to.deep.include({
            usesVars: [ "imprint-panel-width" ],
            setsVars: [ "imprint-panel-width" ],
            appliesClasses: [ "imprint-block-family" ],
        });
        expect(entries.get("imprint-block-family")?.appliedByClasses).to.deep.equal([ "imprint-panel" ]);
        expect(varEntries.get("imprint-panel-width")).to.deep.include({
            usedByClasses: [ "--shadow", "imprint-panel" ],
            setByClasses: [ "imprint-panel" ],
        });
    });
});
