import { reference } from "astro:content";
import { z } from "astro/zod";

export const colorHueSchema = z.array(reference('colors'));