import { getCollection, type CollectionEntry } from "astro:content";

/**
 * gets every HTML element whose style belongs to a page, in the order they are written in the CSS
 */
export async function getCssElementsForPage(url: URL): Promise<CollectionEntry<"CssElements">[]> {
    // shorthand; for example, `modern-typography/headings`
    const pageId = url.pathname.replace(/^\/|\/$|\.html$/g, "");
    const elements = await getCollection("CssElements", ({ data }) => data.docsPage?.id === pageId);

    // robustness
    if (elements.length === 0) {
        throw new Error("there are no HTML elements for the page '" + pageId + "'");
    }

    // all done
    return elements.sort((a, b) => a.data.order - b.data.order);
}
