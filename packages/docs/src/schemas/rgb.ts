import { z } from "astro/zod";

export const rgbSchema = z.object({
    red: z.number(),
    green: z.number(),
    blue: z.number(),
});