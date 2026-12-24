import { reference } from "astro:content";
import { z } from "astro/zod";

export const colorAliasSchema = z.array(reference('colors'));