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

/** these files are generated from the CSS, by `npm run update-css` */
export const cssVarSchema = z.strictObject({
    name: z.string().startsWith("--"),
    description: z.string().min(1),
    type: z.enum(["color", "font-family", "group", "integer", "line-style", "size"]),

    // as written in the CSS, and with any `var()` replaced by its value
    value: z.string().min(1),
    resolvedValue: z.string().min(1),

    // the named color that the value comes from
    color: reference("colors").optional(),

    // where the variable comes in its CSS file
    order: z.int().positive(),

    // the page that covers this variable, and the pages whose styles use it
    docsPage: reference("docs").optional(),
    usedOnPages: z.array(reference("docs")),

    usesVars: z.array(reference("CssVars")),
    usedByVars: z.array(reference("CssVars")),
    usedByClasses: z.array(reference("CssClasses")),
    setByClasses: z.array(reference("CssClasses")),
    usedByElements: z.array(reference("CssElements")),
    setByElements: z.array(reference("CssElements")),
    usedByDevices: z.array(reference("Devices")),
    setByDevices: z.array(reference("Devices")),
});
