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
import { describe, it } from "mocha";
import { findClassNames, findStyledClassNames } from "./findClassNames.ts";

describe("findClassNames()", () => {
    it("finds every class, including those in :not() and :where()", () => {
        const names = findClassNames(":where(.imprint-modern) p.p--leader:not(.--subtle)");

        expect([ ...names ]).to.deep.equal([ "imprint-modern", "p--leader", "--subtle" ]);
    });

    it("isn't confused by a decimal point", () => {
        expect([ ...findClassNames("li:nth-child(1.5)") ]).to.deep.equal([]);
    });
});

describe("findStyledClassNames()", () => {
    const cases: Record<string, string[]> = {
        ".imprint-panel.--subtle": [ "imprint-panel", "--subtle" ],
        ":where(.imprint-modern) h1": [],
        ":where(.imprint-modern) p.p--leader": [ "p--leader" ],
        ".table-grid table:not(:where(.table-unstyled, .table-grid .table-unstyled *))": [ "table-grid" ],
        ":where(.--imprint-primary, .--imprint-info)": [ "--imprint-primary", "--imprint-info" ],
    };

    for (const [ selector, expected ] of Object.entries(cases)) {
        it("finds " + (expected.join(" and ") || "nothing") + " in " + selector, () => {
            expect([ ...findStyledClassNames(selector) ]).to.deep.equal(expected);
        });
    }

    it("rejects a bracket that is never closed", () => {
        expect(() => findStyledClassNames("a:not(.b")).to.throw("never closed");
    });
});
