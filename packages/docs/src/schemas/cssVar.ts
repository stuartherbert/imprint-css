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
