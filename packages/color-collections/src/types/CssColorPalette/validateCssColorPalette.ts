//
// Copyright (c) 2024-present Ganbaro Digital Ltd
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

import { DEFAULT_DATA_PATH, HashMap, UnsupportedTypeError, recast, validate, validateObject, validateObjectNotEmpty, type AnyHashMap, type AppErrorOr, type TypeValidatorOptions } from "@safelytyped/core-types";
import type { CssColorPalette } from "./CssColorPalette.type";
import { isCssColorDefinition } from "../CssColorDefinition/isCssColorDefinition";

export function validateCssColorPalette
(
    input: unknown,
    {
        path = DEFAULT_DATA_PATH,
    }: Partial<TypeValidatorOptions> = {}
): AppErrorOr<Partial<CssColorPalette>>
{
    return validate(input)
        .next((x) => validateObject(x, { path }))
        .next((x) => validateObjectNotEmpty(x, { path }))
        .next((x) => validateObjectContainsColors(x, { path }))
        .value();
}

function validateObjectContainsColors
(
    input: AnyHashMap,
    {
        path = DEFAULT_DATA_PATH,
    }: Partial<TypeValidatorOptions> = {}
): AppErrorOr<Partial<CssColorPalette>>
{
    // all keys in this object must be acceptable color definitions
    if (HashMap.every(input, (val) => isCssColorDefinition(val))) {
        return recast<AnyHashMap, Partial<CssColorPalette>>(input);
    }

    // if we get here, we have a problem
    return new UnsupportedTypeError({
        public: {
            dataPath: path,
            expected: "CssColorPalette",
            actual: "something else"
        }
    });
}