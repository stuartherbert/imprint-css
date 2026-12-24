import { z } from "astro/zod";

export const hsvSchema = z.object({
    hue: z.number(),
    saturation: z.number(),
    value: z.number(),
});