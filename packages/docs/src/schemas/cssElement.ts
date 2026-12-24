import { reference } from "astro:content";
import { z } from "astro/zod";
import { styleRuleSchema } from "./styleRule";

/** these files are generated from the CSS, by `npm run update-css` */
export const cssElementSchema = z.strictObject({
    name: z.string().regex(/^[a-z][a-z0-9]*$/),
    description: z.string().min(1),

    // where the element comes in its CSS file
    order: z.int().positive(),

    // the page that covers this element
    docsPage: reference("docs").optional(),

    // the class that the element is only styled inside
    onlyInside: reference("CssClasses").optional(),

    rules: z.array(styleRuleSchema).min(1),

    usesVars: z.array(reference("CssVars")),
    setsVars: z.array(reference("CssVars")),
    appliesClasses: z.array(reference("CssClasses")),
    usesTypeSizes: z.array(reference("TypeSizes")),
});
