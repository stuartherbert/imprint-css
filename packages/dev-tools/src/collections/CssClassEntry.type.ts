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

import type { ClassKind, ClassModifier } from "../docs/collectClassDocs.ts";
import type { StyleRule } from "./StyleRule.type.ts";

/**
 * describes one CSS class, for the docs site's `CssClasses` collection
 *
 * each entry's ID is its name; for a family, `-family` replaces the `-*` on the end
 */
export interface CssClassEntry {
    name: string;
    kind: ClassKind;
    description: string;

    /** where the class comes in its CSS file: 1 for the first class, 2 for the next, and so on */
    order: number;

    /** the ID of the docs page that covers this class, if there is one */
    docsPage?: string;

    /** the ID of the class that this one only works inside, if there is one */
    onlyInside?: string;

    /** HTML that shows how to use the class */
    examples: string[];

    modifiers: ClassModifier[];
    rules: StyleRule[];

    /** for a family, the CSS of each class in it */
    members: CssClassMember[];

    /** the IDs of the variables that this class's rules use, and the ones they set */
    usesVars: string[];
    setsVars: string[];

    /** the IDs of the classes that this one applies with `@apply`, and the ones that apply this one */
    appliesClasses: string[];
    appliedByClasses: string[];

    /** the IDs of the type sizes that this class's rules apply */
    usesTypeSizes: string[];

    /** the IDs of the HTML elements whose styles apply this class */
    appliedByElements: string[];
}

export interface CssClassMember {
    name: string;
    css: string;
}
