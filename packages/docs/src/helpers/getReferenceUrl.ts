import type { CollectionEntry } from "astro:content";

type ReferenceEntry = CollectionEntry<"CssVars"> | CollectionEntry<"CssClasses"> | CollectionEntry<"CssElements">;

/** the folder that holds each collection's reference pages */
const REFERENCE_FOLDERS: Record<ReferenceEntry["collection"], string> = {
    CssClasses: "css-classes",
    CssElements: "css-elements",
    CssVars: "css-variables",
};

/**
 * gets the address of an entry's reference page
 */
export function getReferenceUrl(entry: ReferenceEntry): string {
    return "/reference/" + REFERENCE_FOLDERS[entry.collection] + "/" + entry.id;
}
