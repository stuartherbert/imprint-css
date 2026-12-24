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


const SIMPLE_CALC = /calc\(\s*(-?\d*\.?\d+)([a-z%]*)\s*([*/+-])\s*(-?\d*\.?\d+)([a-z%]*)\s*\)/g;

/**
 * folds `calc()` expressions of two plain numbers, e.g. `calc(0.25rem * 4)`
 */
export function foldCalc(value: string): string {
    let previous: string;
    let result = value;
    do {
        previous = result;
        result = result.replace(SIMPLE_CALC, (expression, a: string, unitA: string, operator: string, b: string, unitB: string) => {
            const folded = foldOperation(parseFloat(a), unitA, operator, parseFloat(b), unitB);
            return folded ?? expression;
        });
    } while (result !== previous);
    return result;
}

function foldOperation(a: number, unitA: string, operator: string, b: number, unitB: string): string | undefined {
    const format = (n: number, unit: string) => String(Number(n.toFixed(6))) + unit;

    switch (operator) {
        case "*":
            return unitA.length > 0 && unitB.length > 0 ? undefined : format(a * b, unitA || unitB);
        case "/":
            return unitB.length > 0 || b === 0 ? undefined : format(a / b, unitA);
        default:
            if (unitA !== unitB) {
                return undefined;
            }
            return format(operator === "+" ? a + b : a - b, unitA);
    }
}
