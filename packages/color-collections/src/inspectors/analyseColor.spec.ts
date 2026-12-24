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


import { describe } from "mocha";
import { ALL_COLORS, analyseColor, DEFAULT_BG, DEFAULT_FG } from "@imprintcss/color-collections";
import { makeCssColor } from "@safelytyped/css-color";
import { expect } from "chai";

describe("analyseColor", () => {
    describe("pairings", () => {
        it("pairs every dark color with the light color, and every other color with the dark color", () => {
            // ----------------------------------------------------------------
            // explain your test

            // this test proves that analyseColor() follows the rule on the
            // Color Contrast page of the docs: never pair a dark color with
            // another dark color

            // ----------------------------------------------------------------
            // setup your test

            const analyses = Object.entries(ALL_COLORS).map(([ name, definition ]) => ({
                name,
                analysis: analyseColor(makeCssColor(definition)),
            }));

            // ----------------------------------------------------------------
            // perform the change

            const wrongPairings = analyses
                .filter(({ analysis }) => {
                    const expectedValue = analysis.general.isDark ? DEFAULT_BG.hex : DEFAULT_FG.hex;
                    return analysis.pairings.background !== expectedValue;
                })
                .map(({ name }) => name);

            // ----------------------------------------------------------------
            // test the results

            expect(wrongPairings).eqls([]);
        });

        [
            { luma: 127, definition: "#7f7f7f", background: DEFAULT_BG.hex, foreground: DEFAULT_FG.hex },
            { luma: 127.587, definition: "#7f807f", background: DEFAULT_BG.hex, foreground: DEFAULT_FG.hex },
            { luma: 128, definition: "#808080", background: DEFAULT_FG.hex, foreground: DEFAULT_BG.hex },
        ].forEach(({ luma, definition, background, foreground }) => {
            it("switches when the luma reaches 128: " + luma, () => {
                // ----------------------------------------------------------------
                // explain your test

                // this test proves that analyseColor() uses the same limit
                // for a dark color as the Color Contrast page of the docs

                // ----------------------------------------------------------------
                // perform the change

                const actualValue = analyseColor(makeCssColor(definition));

                // ----------------------------------------------------------------
                // test the results

                expect(actualValue.general.luma).equals(luma);
                expect(actualValue.pairings).eqls({ background, foreground });
            });
        });
    });
});
