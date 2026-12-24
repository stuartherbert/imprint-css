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
import { cmykSchema } from "./cmyk";
import { hslSchema } from "./hsl";
import { hsvSchema } from "./hsv";
import { hwbSchema } from "./hwb";
import { oklchSchema } from "./oklch";
import { renderableSchema } from "./renderable";
import { rgbSchema } from "./rgb";

const wcagContrastSchema = z.object({
    A_normal: z.boolean(),
    AA_normal: z.boolean(),
    AA_large: z.boolean(),
    AA_ui: z.boolean(),
    AAA_normal: z.boolean(),
    AAA_large: z.boolean(),
    large: z.enum(["AAA", "AA", "not accessible"]),
    normal: z.enum(["AAA", "AA", "A", "not accessible"]),
    ui: z.enum(["AA", "not accessible"]),
});

const pairedWithColorSchema = z.object({
    clearContrast: z.boolean(),
    contrastRatio: z.number(),
    wcagContrast: wcagContrastSchema,
    recommendedForHeadings: z.boolean(),
    passableForHeadings: z.boolean(),
    recommendedForBodyContent: z.boolean(),
    passableForBodyContent: z.boolean(),
    passableForUi: z.boolean(),
});

const huesEnum = z.enum([
    "black",
    "white",
    "gray",
    "red",
    "brown",
    "orange",
    "yellow",
    "lime",
    "chartreuse",
    "green",
    "springgreen",
    "teal",
    "cyan",
    "azure",
    "indigo",
    "blue",
    "violet",
    "magenta",
    "fuchsia",
    "purple",
    "rose",
    "pink",
]);
const generalSchema = z.object({
    hues: z.array(huesEnum),
    tonality: z.enum(['light', 'midtone', 'dark']),
    isDark: z.boolean(),
    isMidtone: z.boolean(),
    isLight: z.boolean(),
    luma: z.number(),
    relativeLuminance: z.number(),
});

const pairingSchema = z.object({
    background: z.string().startsWith('#'),
    foreground: z.string().startsWith('#'),
});

export const colorsSchema = renderableSchema.extend({
    // for compatibility with the page layout template
    prev: reference('colors').optional(),
    next: reference('colors').optional(),

    // the color analysis data
    name: z.string(),
    jsName: z.string(),
    definition: z.string().startsWith('#'),
    hex: z.string().startsWith('#'),
    oklch: oklchSchema,
    cmyk: cmykSchema,
    hsl: hslSchema,
    hsv: hsvSchema,
    hwb: hwbSchema,
    rgb: rgbSchema,
    general: generalSchema,
    pairedWithLightColor: pairedWithColorSchema,
    pairedWithDarkColor: pairedWithColorSchema,
    pairings: pairingSchema,
});
