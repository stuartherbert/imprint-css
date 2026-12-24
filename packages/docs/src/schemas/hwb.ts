import { z } from "astro/zod";

export const hwbSchema = z.object({
    hue: z.number(),
    whiteness: z.number(),
    blackness: z.number(),
});