import { z } from "astro/zod";

export const renderableSchema = z.object({
    collection: z.string().optional().default("docs"),
    title: z.string(),
    description: z.string(),
    navSection: z.string(),
});
