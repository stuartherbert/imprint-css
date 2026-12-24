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
import { buildCssVarEntries } from "./buildCssVarEntries.ts";
import { buildDeviceEntries } from "./buildDeviceEntries.ts";
import { buildTypeSizeEntries } from "./buildTypeSizeEntries.ts";
import { linkCollections } from "./linkCollections.ts";

const CSS = `
/** @targets smart phones */
@custom-variant a (@media (max-width: 640px));

/** @targets small tablets */
@custom-variant b-t (@media (min-width: 641px) and (hover: none));

:root {
    /**
     * font size
     *
     * @type size
     */
    --imprint-size: 16px;

    /**
     * font size for tablets
     *
     * @type size
     */
    --imprint-size-tablet: 20px;
}

@variant b-t {
    :root {
        --imprint-size: var(--imprint-size-tablet);
    }
}
`;

describe("buildDeviceEntries()", () => {
    const root = parseStylesheet(CSS, "screens.css");

    it("describes each device group, in the order they are written", () => {
        const entries = buildDeviceEntries(root, new Set([ "screens" ]));

        expect([ ...entries.values() ]).to.deep.equal([
            {
                name: "a",
                mediaQuery: "@media (max-width: 640px)",
                screenWidth: "up to 640px",
                targetDevices: "smart phones",
                order: 1,
                docsPage: "screens",
                setsVars: [],
            },
            {
                name: "b-t",
                mediaQuery: "@media (min-width: 641px) and (hover: none)",
                screenWidth: "641px and above",
                targetDevices: "small tablets",
                order: 2,
                docsPage: "screens",
                setsVars: [ { var: "imprint-size", value: "var(--imprint-size-tablet)", resolvedValue: "20px" } ],
            },
        ]);
    });

    it("links each variable to the device groups that change it", () => {
        const varEntries = buildCssVarEntries(root, new Set());
        linkCollections({
            cssClasses: new Map(),
            cssElements: new Map(),
            cssVars: varEntries,
            devices: buildDeviceEntries(root, new Set()),
            typeSizes: buildTypeSizeEntries(root, new Set()),
        });

        expect(varEntries.get("imprint-size")?.setByDevices).to.deep.equal([ "b-t" ]);
        expect(varEntries.get("imprint-size-tablet")).to.deep.include({ usedByDevices: [ "b-t" ], setByDevices: [] });
    });

    it("rejects a device group that sets a variable with no entry", () => {
        const collections = {
            cssClasses: new Map(),
            cssElements: new Map(),
            cssVars: new Map(),
            devices: buildDeviceEntries(root, new Set()),
            typeSizes: new Map(),
        };
        expect(() => linkCollections(collections)).to.throw("has no entry");
    });
});
