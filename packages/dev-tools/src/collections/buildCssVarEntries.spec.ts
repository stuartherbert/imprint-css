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
import { loadStylesheet, parseStylesheet } from "../stylesheet/loadStylesheet.ts";
import { buildCssVarEntries } from "./buildCssVarEntries.ts";

const CSS = `
@theme {
    /** @colors imprint */
    --color-imprint-blackgold: #222;
}
@layer base {
    :root {
        /**
         * default color for text
         *
         * @type color
         */
        --imprint-color: var(--color-imprint-blackgold);

        /**
         * color of the line below H1
         *
         * @type color
         */
        --imprint-h1-underline-color: var(--imprint-color);

        /**
         * background color for MARK elements
         *
         * @type color
         */
        --imprint-mark-background-color: yellow;

        /**
         * width of the line below H1
         *
         * @type size
         */
        --imprint-h1-underline-width: calc(var(--imprint-width) * 2);

        /**
         * width of a line
         *
         * @type size
         */
        --imprint-width: 1px;
    }
}
`;

const buildEntries = (file: string, docsPages: string[] = []) => {
    const root = parseStylesheet(CSS, file);
    return buildCssVarEntries(root, new Set(docsPages));
};

describe("buildCssVarEntries()", () => {
    it("describes each documented variable, keyed by its name without the leading --", () => {
        const entries = buildEntries("index.css");

        expect([ ...entries.keys() ]).to.have.members([
            "imprint-color",
            "imprint-h1-underline-color",
            "imprint-mark-background-color",
            "imprint-h1-underline-width",
            "imprint-width",
        ]);
        expect(entries.get("imprint-h1-underline-width")).to.deep.equal({
            name: "--imprint-h1-underline-width",
            description: "width of the line below H1",
            type: "size",
            value: "calc(var(--imprint-width) * 2)",
            resolvedValue: "calc(1px * 2)",
            color: undefined,
            order: 4,
            docsPage: undefined,
            usedOnPages: [],
            usesVars: [ "imprint-width" ],
            usedByVars: [],
            usedByClasses: [],
            setByClasses: [],
            usedByElements: [],
            setByElements: [],
            usedByDevices: [],
            setByDevices: [],
        });
    });

    it("links each variable to the ones it uses, and the ones that use it", () => {
        const entries = buildEntries("index.css");

        expect(entries.get("imprint-h1-underline-color")?.usesVars).to.deep.equal([ "imprint-color" ]);
        expect(entries.get("imprint-color")?.usedByVars).to.deep.equal([ "imprint-h1-underline-color" ]);
    });

    it("finds the named color behind a value, however many variables away it is", () => {
        const entries = buildEntries("index.css");

        expect(entries.get("imprint-color")?.color).to.equal("imprint-blackgold");
        expect(entries.get("imprint-h1-underline-color")?.color).to.equal("imprint-blackgold");
        expect(entries.get("imprint-mark-background-color")?.color).to.equal(undefined);
    });

    it("leaves out the docs page if there isn't one", () => {
        expect(buildEntries("index.css", [ "tables" ]).get("imprint-color")?.docsPage).to.equal(undefined);
    });

    it("finds the docs page with the same name as the CSS file", () => {
        const root = loadStylesheet("src/_fixtures/pages/index.css");
        const entries = buildCssVarEntries(root, new Set([ "typography/headings", "tables" ]));

        expect(entries.get("imprint-h1-width")?.docsPage).to.equal("typography/headings");
        expect(entries.get("imprint-table-width")?.docsPage).to.equal("tables");
    });

    it("lists the pages whose styles use each variable, including through @apply", () => {
        const root = loadStylesheet("src/_fixtures/pages/index.css");
        const entries = buildCssVarEntries(root, new Set([ "typography/headings", "tables" ]));

        expect(entries.get("imprint-h1-width")?.usedOnPages).to.deep.equal([ "tables", "typography/headings" ]);
        expect(entries.get("imprint-table-width")?.usedOnPages).to.deep.equal([ "tables" ]);
    });

    it("numbers the variables in the order they are written, starting again for each file", () => {
        const single = buildEntries("index.css");
        expect([ ...single.values() ].map((entry) => entry.order)).to.deep.equal([ 1, 2, 3, 4, 5 ]);
        expect([ ...single.keys() ][0]).to.equal("imprint-color");

        const root = loadStylesheet("src/_fixtures/pages/index.css");
        const entries = buildCssVarEntries(root, new Set());
        expect([ ...entries.values() ].map((entry) => entry.order)).to.deep.equal([ 1, 1 ]);
    });
});
