import { reference } from "astro:content";
import { z } from "astro/zod";

export const colorGroupSchema = z.array(reference('colors'));