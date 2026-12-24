//
// Copyright (c) 2023-present Ganbaro Digital Ltd
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions
// are met:
//
//   * Re-distributions of source code must retain the above copyright
//     notice, this list of conditions and the following disclaimer.
//
//   * Redistributions in binary form must reproduce the above copyright
//     notice, this list of conditions and the following disclaimer in
//     the documentation and/or other materials provided with the
//     distribution.
//
//   * Neither the names of the copyright holders nor the names of his
//     contributors may be used to endorse or promote products derived
//     from this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS
// FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
// COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT,
// INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING,
// BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
// LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
// CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
// LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN
// ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
// POSSIBILITY OF SUCH DAMAGE.
//

import { getCollection, getEntry } from 'astro:content';
import imprintConfig from "../../imprint.config";

type NavItems = string[];
interface DocItem {
    data: {
        title: string;
        description: string;
        navSection: string;
        prev?: {
            collection: "docs";
            id: string;
        } | undefined;
        next?: {
            collection: "docs";
            id: string;
        } | undefined;
    }
}

export function getNavSection(navList: Map<string, NavItems>, sectionName: string) {
    const existingNavList = navList.get(sectionName);
    if (existingNavList) {
        return existingNavList;
    }

    // section does not exist, so create it and add it to the map
    const newNavItem: NavItems = [];
    navList.set(sectionName, newNavItem);
    return newNavItem;
}

// this will hold all of our nav sections, and the pages inside them
export const navList = new Map<string, NavItems>();

// this will hold all of our docs
export const docList = new Map<string, DocItem>();

export async function buildNavList(navList: Map<string, NavItems>, docList: Map<string, DocItem>) {
    for (const navSection of imprintConfig.navSections) {
        // shorthand!
        const navSectionName = navSection.name;

        // this is the list that we are going to populate
        const navItems: NavItems = [];

        // this is all the docs that are in this section
        const docs = await getCollection('docs', ({data}) => data.navSection === navSectionName );

        // some robustness checks!
        if (docs.length === 0) {
            // nothing to see here
            navList.set(navSectionName, navItems);
            return;
        }
        const firstDocs = docs.filter((doc) => doc.data.prev === undefined);
        if (firstDocs.length > 1) {
            throw new Error("section " + navSectionName + " has " + firstDocs.length + " items with no 'prev' frontmatter defined");
        }
        const firstDoc = firstDocs[0];
        if (firstDoc === undefined) {
            throw new Error("section " + navSectionName + " has no item with 'prev' undefined");
        }

        const lastDocs = docs.filter((doc) => doc.data.next === undefined);
        if (lastDocs.length > 1) {
            throw new Error("section " + navSectionName + " has " + lastDocs.length + " items with no 'next' frontmatter defined");
        }
        const lastDoc = lastDocs[0];
        if (lastDoc === undefined) {
            throw new Error("section " + navSectionName + " has no item with 'next' undefined");
        }

        // we always want this
        navItems.push(firstDoc.id);
        docList.set(firstDoc.id, firstDoc);

        // this will track our next doc
        let nextDoc = firstDoc;
        while(nextDoc.data.next !== undefined) {
            const nextContent = await getEntry("docs", nextDoc.data.next.id);
            if (nextContent === undefined) {
                throw new Error("cannot find docs entry " + JSON.stringify(nextDoc.data.next));
            }
            const nextSlug = nextContent.id;
            const maybeNextDoc = docs.find((doc) => doc.id === nextSlug);
            if (maybeNextDoc === undefined) {
                throw new Error("section " + navSectionName + ": cannot find " + nextSlug);
            }
            // at this point, we know that we have a good document!
            nextDoc = maybeNextDoc;
            navItems.push(nextDoc.id);
            docList.set(nextDoc.id, nextDoc);
        }

        // we just need to add this to the final list
        navList.set(navSectionName, navItems);
    }
};

await buildNavList(navList, docList);