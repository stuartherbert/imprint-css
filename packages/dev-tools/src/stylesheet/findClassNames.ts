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

import { findClosingParen } from "../vars/resolveVarReferences.ts";

const CLASS_NAME = /\.(-{0,2}[a-zA-Z][\w-]*)/g;

/**
 * finds every class mentioned anywhere in a selector
 */
export function findClassNames(selector: string): Set<string> {
    const matches = selector.matchAll(CLASS_NAME);
    return new Set([ ...matches ].map((match) => match[1]));
}

/**
 * finds the classes that a selector gives styles to
 *
 * this leaves out the classes that only limit where the styles apply, such as `imprint-modern` in
 * `:where(.imprint-modern) h1`, and `table-unstyled` in `table:not(.table-unstyled)`
 */
export function findStyledClassNames(selector: string): Set<string> {
    // shorthand
    const trimmed = selector.trim();

    // special case: the selector is a list of classes, wrapped in `:where()` to give it no specificity
    if (trimmed.startsWith(":where(") && findClosingParen(trimmed, 6) === trimmed.length - 1) {
        return findClassNames(trimmed);
    }

    // general case
    const withoutNot = removePseudoClass(trimmed, ":not(");
    const withoutWhere = removePseudoClass(withoutNot, ":where(");
    return findClassNames(withoutWhere);
}

/**
 * removes a pseudo-class that has a selector in brackets, such as `:not(nav a)`, wherever it is
 */
export function removePseudoClass(selector: string, pseudoClass: string): string {
    let result = selector;
    let start = result.indexOf(pseudoClass);

    while (start !== -1) {
        const end = findClosingParen(result, start + pseudoClass.length - 1);

        // robustness
        if (end === -1) {
            throw new Error("the selector \"" + selector + "\" has a bracket that is never closed");
        }

        result = result.slice(0, start) + result.slice(end + 1);
        start = result.indexOf(pseudoClass);
    }

    // all done
    return result;
}
