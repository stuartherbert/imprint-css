import { getCollection, type CollectionEntry } from "astro:content";

/**
 * gets every CSS class that belongs to a page, in the order they are written in the CSS
 */
export async function getCssClassesForPage(url: URL): Promise<CollectionEntry<"CssClasses">[]> {
    // shorthand; for example, `modern-typography/headings`
    const pageId = url.pathname.replace(/^\/|\/$|\.html$/g, "");
    const classes = await getCollection("CssClasses", ({ data }) => data.docsPage?.id === pageId);

    // robustness
    if (classes.length === 0) {
        throw new Error("there are no CSS classes for the page '" + pageId + "'");
    }

    // all done
    return classes.sort((a, b) => a.data.order - b.data.order);
}
