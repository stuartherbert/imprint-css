import { z } from "astro/zod";

export const hslSchema = z.object({
    hue: z.number(),
    saturation: z.number(),
    luminosity: z.number(),
});