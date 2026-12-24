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

import { reference } from "astro:content";
import { z } from "astro/zod";

const remSchema = z.string().regex(/^\d+(\.\d+)?rem$/);

/** these files are generated from the CSS, by `npm run update-css` */
export const typeSizeSchema = z.strictObject({
    name: z.string().regex(/^[a-z]+$/),
    purpose: z.string().min(1),

    // where the size comes in its CSS file
    order: z.int().positive(),

    // the page that covers this size
    docsPage: reference("docs").optional(),

    fontSize: remSchema,
    lineHeight: remSchema,
    fontWeight: z.string().regex(/^[1-9]00$/),
    marginBottom: remSchema,
    nestedMarginTop: remSchema,

    // the Tailwind theme variables that define this size, as they are written in the CSS
    themeVars: z.array(z.strictObject({
        name: z.string().startsWith("--"),
        value: z.string().min(1),
    })).min(1),

    usedByClasses: z.array(reference("CssClasses")),
    usedByElements: z.array(reference("CssElements")),
});
