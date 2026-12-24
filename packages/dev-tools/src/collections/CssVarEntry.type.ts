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

import type { VarType } from "../vars/VarType.type.ts";

/**
 * describes one CSS variable, for the docs site's `CssVars` collection
 *
 * each entry's ID is its name, without the leading `--`
 */
export interface CssVarEntry {
    name: string;
    description: string;
    type: VarType;

    /** as written in the stylesheet */
    value: string;

    /** with any `var()` references resolved */
    resolvedValue: string;

    /** the ID of the named color that the value comes from, if there is one */
    color?: string;

    /** where the variable comes in its CSS file: 1 for the first variable, 2 for the next, and so on */
    order: number;

    /** the ID of the docs page that covers this variable, if there is one */
    docsPage?: string;

    /** the IDs of the docs pages whose styles use this variable */
    usedOnPages: string[];

    /** the IDs of the variables that this one's value refers to */
    usesVars: string[];

    /** the IDs of the variables whose values refer to this one */
    usedByVars: string[];

    /** the IDs of the classes whose rules use this variable, and the ones that change its value */
    usedByClasses: string[];
    setByClasses: string[];

    /** the IDs of the HTML elements whose rules use this variable, and the ones that change its value */
    usedByElements: string[];
    setByElements: string[];

    /** the IDs of the device groups that use this variable, and the ones that change its value */
    usedByDevices: string[];
    setByDevices: string[];
}
