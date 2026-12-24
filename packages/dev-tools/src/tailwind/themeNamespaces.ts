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

export const RPX_NAMESPACES = [ "spacing", "text", "leading", "radius" ] as const;

const RPX_PROPERTY = new RegExp("^--(" + RPX_NAMESPACES.join("|") + ")-(.+)$");

export function getRpxKey(prop: string): string | undefined {
    return RPX_PROPERTY.exec(prop)?.[2];
}

export function getTypographyProperties(styleName: string) {
    return {
        fontSize: "--text-" + styleName,
        lineHeight: "--text-" + styleName + "--line-height",
        fontWeight: "--font-weight-" + styleName,
        marginBottom: "--imprint-margin-bottom-" + styleName,
        nestedMarginTop: "--imprint-nested-margin-top-" + styleName,
    };
}

export function getColorKey(prop: string): string | undefined {
    return /^--color-(.+)$/.exec(prop)?.[1];
}

export interface CustomVariant {
    name: string;
    mediaQuery: string;
}

/**
 * supports the shorthand form: `@custom-variant name (@media ...);`
 */
export function parseCustomVariant(params: string): CustomVariant | undefined {
    const match = /^([\w-]+)\s+\((@media\s+[^]+)\)$/.exec(params.trim());
    if (match === null) {
        return undefined;
    }
    return { name: match[1], mediaQuery: match[2].replace(/\s+/g, " ").trim() };
}
