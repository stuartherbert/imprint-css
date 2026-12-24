import { z } from "astro/zod";

export const oklchSchema = z.object({
    lightness: z.number(),
    chroma: z.number(),
    hue: z.number(),
});