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

import * as csstree from "css-tree";
import type { VarType } from "./VarType.type.ts";

const CSS_WIDE_KEYWORDS = new Set([ "inherit", "initial", "unset", "revert", "revert-layer" ]);

type Matcher = (value: csstree.CssNode) => boolean;

const isMatch = (result: csstree.LexerMatchResult) => !result.error;

/** syntax that browsers support, but css-tree cannot validate yet */
const UNVERIFIABLE_SYNTAX = [
    /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*from\s/i,
];

export function isVerifiable(value: string): boolean {
    return !UNVERIFIABLE_SYNTAX.some((pattern) => pattern.test(value));
}

const MATCHERS: Record<Exclude<VarType, "group">, Matcher> = {
    "color": (value) => isMatch(csstree.lexer.matchType("color", value)),
    "font-family": (value) => isMatch(csstree.lexer.matchProperty("font-family", value)),
    "integer": (value) => isMatch(csstree.lexer.matchType("integer", value)),
    "line-style": (value) => isMatch(csstree.lexer.matchType("line-style", value)),
    "size": (value) => isMatch(csstree.lexer.match("<length-percentage>{1,4}", value)),
};

/**
 * does the given value (with any `var()` references already resolved)
 * match the syntax for the given type?
 *
 * `undefined` when the value uses syntax that css-tree cannot validate
 */
export function matchesVarType(type: VarType, value: string): boolean | undefined {
    if (type === "group" || CSS_WIDE_KEYWORDS.has(value.trim())) {
        return true;
    }
    if (!isVerifiable(value)) {
        return undefined;
    }

    try {
        return MATCHERS[type](csstree.parse(value, { context: "value" }));
    }
    catch {
        return false;
    }
}

/**
 * `undefined` when css-tree does not know the property, or cannot
 * validate the value's syntax
 */
export function isValidPropertyValue(property: string, value: string): boolean | undefined {
    if (!isVerifiable(value)) {
        return undefined;
    }

    let result: csstree.LexerMatchResult;
    try {
        result = csstree.lexer.matchProperty(property, csstree.parse(value, { context: "value" }));
    }
    catch {
        return false;
    }

    if (result.error?.name === "SyntaxReferenceError") {
        return undefined;
    }
    return !result.error;
}
