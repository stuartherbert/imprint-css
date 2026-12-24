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

import { findStyledClassNames, removePseudoClass } from "./findClassNames.ts";

const ELEMENT_NAME = /^[a-z][a-z0-9]*/;

/**
 * finds the HTML element that a single selector styles, whatever its class
 *
 * for example, this is `code` for `:where(.imprint-modern) a code`, and `undefined` for `p.p--leader`
 */
export function findStyledElement(selector: string): string | undefined {
    // special case: the selector styles a class
    if (findStyledClassNames(selector).size > 0) {
        return undefined;
    }

    // take out anything that only limits which elements match
    const pseudoClasses = [ ":not(", ":where(", ":has(" ];
    const simplified = pseudoClasses.reduce(removePseudoClass, selector).trim();

    // the last part of the selector is the one that gets the styles
    const lastPart = simplified.split(/[\s>+~]+/).at(-1) ?? "";
    return ELEMENT_NAME.exec(lastPart)?.[0];
}
