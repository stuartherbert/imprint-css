//
// Copyright (c) 2025-present Ganbaro Digital Ltd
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


import { describe } from "mocha";
import { paletteToDefinitions } from "@imprintcss/color-collections";
import { makeCssHexColorDefinition } from "@safelytyped/css-color";
import { expect } from "chai";

describe("paletteToDefinitions", () => {
    [ "brand", "Brand", "BRAND" ].forEach((paletteName) => {
        it("gives every color a lower-case name, when the palette is called " + paletteName, () => {
            // ----------------------------------------------------------------
            // explain your test

            // this test proves that every color's name is in lower case,
            // including the DEFAULT color, which is named after its palette

            // ----------------------------------------------------------------
            // setup your test

            const palette = {
                DEFAULT: makeCssHexColorDefinition("#ff0000"),
                "500": makeCssHexColorDefinition("#cc0000"),
                "A100": makeCssHexColorDefinition("#990000"),
            };

            const expectedValue = {
                "brand": palette.DEFAULT,
                "brand-500": palette["500"],
                "brand-a100": palette["A100"],
            };

            // ----------------------------------------------------------------
            // perform the change

            const actualValue = paletteToDefinitions(paletteName, palette);

            // ----------------------------------------------------------------
            // test the results

            expect(actualValue).eqls(expectedValue);
        });
    });
});
