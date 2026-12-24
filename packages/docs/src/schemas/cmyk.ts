import { z } from "astro/zod";

export const cmykSchema = z.object({
    cyan: z.number(),
    magenta: z.number(),
    yellow: z.number(),
    key: z.number(),
});