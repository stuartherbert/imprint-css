import { reference } from "astro:content";
import { z } from "astro/zod";

/** these files are generated from the CSS, by `npm run update-css` */
export const deviceSchema = z.strictObject({
    // this is also the prefix to use in Tailwind classes
    name: z.string().regex(/^[a-z](-[dt])?$/),

    mediaQuery: z.string().startsWith("@media "),

    // in words, for people to read
    screenWidth: z.string().min(1),
    targetDevices: z.string().min(1),

    // where the device comes in its CSS file
    order: z.int().positive(),

    // the page that covers this device
    docsPage: reference("docs").optional(),

    // the variables that have a different value on this device
    setsVars: z.array(z.strictObject({
        var: reference("CssVars"),
        value: z.string().min(1),
        resolvedValue: z.string().min(1),
    })),
});
