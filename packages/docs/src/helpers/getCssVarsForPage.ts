import { getCollection, type CollectionEntry } from "astro:content";

/**
 * gets every CSS variable that a page covers, followed by any others that the styles on the page use
 *
 * each group is in the order that the variables are written in the CSS
 */
export async function getCssVarsForPage(url: URL): Promise<CollectionEntry<"CssVars">[]> {
    // shorthand; for example, `modern-typography/headings`
    const pageId = url.pathname.replace(/^\/|\/$|\.html$/g, "");
    const isCovered = ({ data }: CollectionEntry<"CssVars">) => data.docsPage?.id === pageId;
    const isUsed = ({ data }: CollectionEntry<"CssVars">) => data.usedOnPages.some((page) => page.id === pageId);
    const getPageId = ({ data }: CollectionEntry<"CssVars">) => data.docsPage?.id ?? "";

    const vars = await getCollection("CssVars", (entry) => isCovered(entry) || isUsed(entry));

    // robustness
    if (vars.length === 0) {
        throw new Error("there are no CSS variables for the page '" + pageId + "'");
    }

    // all done
    return vars.sort((a, b) => Number(isCovered(b)) - Number(isCovered(a))
        || getPageId(a).localeCompare(getPageId(b))
        || a.data.order - b.data.order);
}
