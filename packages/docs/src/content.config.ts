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
