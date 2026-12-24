import type { Headings } from "../types/headings";

/**
 * builds the "On This Page" list for a page that isn't written in Markdown
 *
 * each heading's ID is its text in lower case, with hyphens for spaces
 */
export function buildHeadings(sections: Record<string, boolean>): Headings {
    return Object.entries(sections)
        .filter(([ , isShown ]) => isShown)
        .map(([ text ]) => ({ depth: 2, slug: text.toLowerCase().replaceAll(" ", "-"), text }));
}
