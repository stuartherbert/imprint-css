import { reference } from "astro:content";
import { z } from "astro/zod";
import { styleRuleSchema } from "./styleRule";

/** these files are generated from the CSS, by `npm run update-css` */
export const cssClassSchema = z.strictObject({
    name: z.string().min(1),
    kind: z.enum(["component", "family", "semantic", "style", "utility"]),
    description: z.string().min(1),

    // where the class comes in its CSS file
    order: z.int().positive(),

    // the page that covers this class
    docsPage: reference("docs").optional(),

    // the class that this one only works inside
    onlyInside: reference("CssClasses").optional(),

    // HTML that shows how to use the class
    examples: z.array(z.string().min(1)),

    modifiers: z.array(z.strictObject({
        name: z.string().startsWith("--"),
        description: z.string().min(1),
    })),

    rules: z.array(styleRuleSchema),

    // for a family such as `imprint-block-*`, the classes in it
    members: z.array(z.strictObject({
        name: z.string().min(1),
        css: z.string().min(1),
    })),

    usesVars: z.array(reference("CssVars")),
    setsVars: z.array(reference("CssVars")),
    appliesClasses: z.array(reference("CssClasses")),
    appliedByClasses: z.array(reference("CssClasses")),
    usesTypeSizes: z.array(reference("TypeSizes")),
    appliedByElements: z.array(reference("CssElements")),
});
