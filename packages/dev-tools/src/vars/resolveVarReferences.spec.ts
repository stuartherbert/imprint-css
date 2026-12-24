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
import { findAllVarReferences, resolveVarReferences } from "./resolveVarReferences.ts";

const lookupFrom = (vars: Record<string, string>) => (name: string) => vars[name];

describe("resolveVarReferences()", () => {
    it("replaces references with their values, recursively", () => {
        const lookup = lookupFrom({ "--a": "var(--b)", "--b": "16px", "--c": "0px" });

        expect(resolveVarReferences("calc(var(--a) + var(--c))", lookup)).to.deep.equal({
            value: "calc(16px + 0px)",
            unresolved: [],
        });
    });

    it("uses the fallback when the property is not defined", () => {
        expect(resolveVarReferences("var(--missing, var(--b))", lookupFrom({ "--b": "1px" })).value).to.equal("1px");
    });

    it("reports references it cannot resolve", () => {
        expect(resolveVarReferences("1px solid var(--missing)", lookupFrom({}))).to.deep.equal({
            value: "1px solid var(--missing)",
            unresolved: [ "--missing" ],
        });
    });

    it("does not loop forever on circular references", () => {
        const lookup = lookupFrom({ "--a": "var(--b)", "--b": "var(--a)" });

        expect(resolveVarReferences("var(--a)", lookup).unresolved).to.deep.equal([ "--a" ]);
    });

    it("finds references nested in fallbacks", () => {
        expect(findAllVarReferences("var(--a, var(--b, 1px))").map((reference) => reference.name)).to.deep.equal([ "--a", "--b" ]);
    });

    it("does not mistake other functions for var()", () => {
        expect(findAllVarReferences("--my-var(1px)")).to.deep.equal([]);
    });
});
