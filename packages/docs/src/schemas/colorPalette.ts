import { reference } from "astro:content";
import { z } from "astro/zod";

export const colorPaletteSchema = z.array(reference('colors'));