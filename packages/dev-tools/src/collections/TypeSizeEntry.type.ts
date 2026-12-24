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

/**
 * describes one type size, for the docs site's `TypeSizes` collection
 *
 * each entry's ID is its name
 */
export interface TypeSizeEntry {
    name: string;

    /** what to use this size for, in words */
    purpose: string;

    /** where the size comes in its CSS file: 1 for the first size, 2 for the next, and so on */
    order: number;

    /** the ID of the docs page that covers this size, if there is one */
    docsPage?: string;

    /** each setting, with any `var()` references resolved */
    fontSize: string;
    lineHeight?: string;
    fontWeight?: string;
    marginBottom?: string;
    nestedMarginTop?: string;

    /** the Tailwind theme variables that define this size, as written in the stylesheet */
    themeVars: ThemeVar[];

    /** the IDs of the classes and HTML elements whose rules apply this size */
    usedByClasses: string[];
    usedByElements: string[];
}

export interface ThemeVar {
    name: string;
    value: string;
}
