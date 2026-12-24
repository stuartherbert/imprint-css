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
import { ALL_COLOR_COLLECTIONS, isCssColorPalette, mustBeCssColorPalette, validateCssColorPalette } from "@imprintcss/color-collections";
import { ObjectCannotBeEmptyError, UnsupportedTypeError } from "@safelytyped/core-types";
import { expect } from "chai";

describe("validateCssColorPalette", () => {
    [
        { description: "null", input: null },
        { description: "a string", input: "#ff0000" },
        { description: "an object with a value that is not a color", input: { "100": "not a color" } },
    ].forEach(({ description, input }) => {
        it("reports the caller's path when given " + description, () => {
            // ----------------------------------------------------------------
            // explain your test

            // this test proves that the error says where the problem is,
            // whichever of the checks finds it

            // ----------------------------------------------------------------
            // setup your test

            const path = "theme.colors.brand";

            // ----------------------------------------------------------------
            // perform the change

            const actualValue = validateCssColorPalette(input, { path });
            const perform = () => mustBeCssColorPalette(input, { path });

            // ----------------------------------------------------------------
            // test the results

            expect(actualValue).is.instanceOf(UnsupportedTypeError);
            expect((actualValue as UnsupportedTypeError).details.extra?.public.dataPath).equals(path);
            expect(perform).to.throw(UnsupportedTypeError);
        });
    });

    [
        { description: "an empty object", input: {} },
        { description: "a Date", input: new Date() },
        { description: "a Map", input: new Map([ [ "100", "#ff0000" ] ]) },
    ].forEach(({ description, input }) => {
        it("rejects an object with no colors: " + description, () => {
            // ----------------------------------------------------------------
            // explain your test

            // this test proves that a palette must have at least one color,
            // and that the type guard and the type guarantee agree

            // ----------------------------------------------------------------
            // setup your test

            const path = "theme.colors.brand";

            // ----------------------------------------------------------------
            // perform the change

            const actualValue = validateCssColorPalette(input, { path });
            const perform = () => mustBeCssColorPalette(input, { path });

            // ----------------------------------------------------------------
            // test the results

            expect(actualValue).is.instanceOf(ObjectCannotBeEmptyError);
            expect((actualValue as ObjectCannotBeEmptyError).details.extra?.public.dataPath).equals(path);
            expect(isCssColorPalette(input)).equals(false);
            expect(perform).to.throw(ObjectCannotBeEmptyError);
        });
    });

    it("accepts every palette in our collections", () => {
        // ----------------------------------------------------------------
        // explain your test

        // this test proves that our own color palettes are all valid

        // ----------------------------------------------------------------
        // setup your test

        const palettes = Object.values(ALL_COLOR_COLLECTIONS)
            .flatMap((collection) => Object.values<unknown>(collection))
            .filter((entry) => typeof entry === "object");
        expect(palettes).is.not.empty;

        // ----------------------------------------------------------------
        // perform the change

        const actualValue = palettes.map((palette) => validateCssColorPalette(palette));

        // ----------------------------------------------------------------
        // test the results

        expect(actualValue).eqls(palettes);
    });
});
