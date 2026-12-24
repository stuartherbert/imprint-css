import { z } from "astro/zod";

/** a rule's CSS, as it is written, and with any `@apply` replaced by the CSS it stands for */
export const styleRuleSchema = z.strictObject({
    css: z.string().min(1),
    expandedCss: z.string().min(1).optional(),
});
