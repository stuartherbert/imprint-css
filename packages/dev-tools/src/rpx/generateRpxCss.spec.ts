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
import { checkStylesheet } from "../check/checkStylesheet.ts";
import { buildSizingUnitSets } from "../collections/buildSizingUnitSets.ts";
import { parseStylesheet } from "../stylesheet/loadStylesheet.ts";
import { calculateRpxValue, generateRpxCss, generateRpxSizes } from "./generateRpxCss.ts";

describe("generateRpxSizes()", () => {
    it("maps each size to its value in px or rem", () => {
        const sizes = generateRpxSizes({ fullCoverage: 5, series: [], maxRootPixel: 0 });

        expect([ ...sizes ]).to.deep.equal([
            [ "1rpx", "1px" ],
            [ "2rpx", "2px" ],
            [ "3rpx", "3px" ],
            [ "4rpx", "0.25rem" ],
            [ "5rpx", "0.3125rem" ],
        ]);
    });

    it("covers every size up to fullCoverage, then each series up to maxRootPixel, in order", () => {
        const sizes = generateRpxSizes({ fullCoverage: 3, series: [ 10, 5 ], maxRootPixel: 20 });

        expect([ ...sizes.keys() ]).to.deep.equal([ "1rpx", "2rpx", "3rpx", "5rpx", "10rpx", "15rpx", "20rpx" ]);
    });

    it("covers 1rpx to 40rpx, then multiples of 2, 3 and 5 up to 1920rpx, by default", () => {
        const sizes = generateRpxSizes();

        expect(sizes).to.have.property("size", 1418);
        expect(sizes).to.include.keys("1rpx", "37rpx", "40rpx", "42rpx", "45rpx", "802rpx", "805rpx", "1920rpx");
        expect(sizes.has("41rpx")).to.equal(false);
        expect(sizes.has("803rpx")).to.equal(false);
        expect([ ...sizes.keys() ].at(-1)).to.equal("1920rpx");
    });

    for (const step of [ 0, -2, 1.5, NaN ]) {
        it("rejects a series of " + step, () => {
            expect(() => generateRpxSizes({ fullCoverage: 3, series: [ 2, step ], maxRootPixel: 20 })).to.throw(RangeError, "got " + step);
        });
    }
});

describe("calculateRpxValue()", () => {
    it("keeps sizes below 4px in px", () => {
        expect([ 1, 3, 4, 6, 220 ].map(calculateRpxValue)).to.deep.equal([ "1px", "3px", "0.25rem", "0.375rem", "13.75rem" ]);
    });
});

describe("generateRpxCss()", () => {
    it("writes one theme property per size in each namespace", () => {
        const css = generateRpxCss({ fullCoverage: 2, series: [], maxRootPixel: 0 });

        for (const namespace of [ "spacing", "text", "leading", "radius" ]) {
            expect(css).to.include("--" + namespace + "-1rpx: 1px;");
            expect(css).to.include("--" + namespace + "-2rpx: 2px;");
        }
    });

    it("writes a file that passes the checker, and gives the docs site its list of sizes", () => {
        const root = parseStylesheet(generateRpxCss({ fullCoverage: 6, series: [], maxRootPixel: 0 }), "rpx.css");

        expect(checkStylesheet(root)).to.deep.equal([]);
        expect(buildSizingUnitSets(root).get("rootPixels")).to.deep.equal({
            "1rpx": "1px",
            "2rpx": "2px",
            "3rpx": "3px",
            "4rpx": "0.25rem",
            "5rpx": "0.3125rem",
            "6rpx": "0.375rem",
        });
    });
});
