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
