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

// Import utilities from `astro:content`
import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { colorsSchema } from "./schemas/color";
import { colorAliasSchema } from "./schemas/colorAlias";
import { colorGroupSchema } from "./schemas/colorGroup";
import { colorHueSchema } from "./schemas/colorHue";
import { colorPaletteSchema } from "./schemas/colorPalette";
import { cssClassSchema } from "./schemas/cssClass";
import { cssElementSchema } from "./schemas/cssElement";
import { cssVarSchema } from "./schemas/cssVar";
import { deviceSchema } from "./schemas/device";
import { docsSchema } from "./schemas/doc";
import { sizingUnitSetSchema } from "./schemas/sizingUnitSet";
import { typeSizeSchema } from "./schemas/typeSize";

// keeps each file's name as its ID; by default, Astro turns names such as `rootPixels` into lower case
const jsonFiles = (base: string) => glob({
    pattern: "*.json",
    base,
    generateId: ({ entry }) => entry.replace(/\.json$/, ""),
});

const docs = defineCollection({
    loader: glob({ pattern: "**/*.mdx", base: "./src/content/docs"}),
    schema: docsSchema,
});

// every collection from here to `sizingUnitSets` is generated from the CSS, by `npm run update-css`
const CssClasses = defineCollection({
    loader: jsonFiles("./src/content/CssClasses"),
    schema: cssClassSchema,
});

const CssElements = defineCollection({
    loader: jsonFiles("./src/content/CssElements"),
    schema: cssElementSchema,
});

const CssVars = defineCollection({
    loader: jsonFiles("./src/content/CssVars"),
    schema: cssVarSchema,
});

const Devices = defineCollection({
    loader: jsonFiles("./src/content/Devices"),
    schema: deviceSchema,
});

const TypeSizes = defineCollection({
    loader: jsonFiles("./src/content/TypeSizes"),
    schema: typeSizeSchema,
});

const sizingUnitSets = defineCollection({
    loader: jsonFiles("./src/content/sizingUnitSets"),
    schema: sizingUnitSetSchema,
});

// the color collections are generated from `@imprintcss/color-collections`, by `npm run update-colors`
const colors = defineCollection({
    loader: glob({ pattern: "*.json", base: "./src/data/colors" }),
    schema: colorsSchema,
});

const colorAliases = defineCollection({
    loader: glob({ pattern: "*.json", base: "./src/data/colorAliases" }),
    schema: colorAliasSchema,
});

const colorGroups = defineCollection({
    loader: glob({ pattern: "*.json", base: "./src/data/colorGroups" }),
    schema: colorGroupSchema,
});

const colorHues = defineCollection({
    loader: glob({ pattern: "*.json", base: "./src/data/colorHues" }),
    schema: colorHueSchema,
});

const colorPalettes = defineCollection({
    loader: glob({ pattern: "*.json", base: "./src/data/colorPalettes" }),
    schema: colorPaletteSchema,
});

export const collections = {
    colors,
    colorAliases,
    colorGroups,
    colorHues,
    colorPalettes,
    docs,
    CssClasses,
    CssElements,
    CssVars,
    Devices,
    TypeSizes,
    sizingUnitSets,
};
