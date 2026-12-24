//
// Copyright (c) 2026-present Ganbaro Digital Ltd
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

import type { Declaration, Node, Root } from "postcss";
import { collectDocs, type DocEntry } from "../docs/collectDocs.ts";
import { findTag } from "../docs/parseDocComment.ts";
import { getColorKey } from "../tailwind/themeNamespaces.ts";
import { buildDefinitionLookup, collectCustomProperties } from "../vars/collectCustomProperties.ts";
import { findAllVarReferences, resolveVarReferences, type VarLookup } from "../vars/resolveVarReferences.ts";
import { isVarType, type VarType } from "../vars/VarType.type.ts";
import type { CssVarEntry } from "./CssVarEntry.type.ts";
import { findDocsPage } from "./findDocsPage.ts";
import { getCssVarId } from "./getCssVarId.ts";

const SINGLE_VAR_REFERENCE = /^var\((--[\w-]+)\)$/;

/** Tailwind classes can use a variable without `var()`, as in `shadow-(color:--imprint-color)` */
const APPLIED_VAR = /--[\w-]+/g;

/**
 * builds an entry for each documented CSS variable, keyed by its ID
 *
 * the stylesheet must have passed `checkStylesheet()`
 */
export function buildCssVarEntries(root: Root, docsPages: ReadonlySet<string>): Map<string, CssVarEntry> {
    // shorthand
    const docs = collectDocs(root);
    const properties = collectCustomProperties(root);
    const lookup = buildDefinitionLookup(properties);
    const docEntries = docs.entries.filter((entry) => entry.kind === "var");

    // our return value
    const entries = new Map<string, CssVarEntry>();

    // describe each variable on its own
    const countByFile = new Map<string | undefined, number>();
    for (const docEntry of docEntries) {
        const file = docEntry.nodes[0].source?.input.file;
        const order = (countByFile.get(file) ?? 0) + 1;
        countByFile.set(file, order);

        const id = getCssVarId(docEntry.name);
        const entry = buildCssVarEntry(docEntry, order, root, lookup, docsPages);
        entries.set(id, entry);
    }

    // link the variables to each other
    addVarLinks(entries);
    addPageLinks(entries, root, docsPages);

    // all done
    return entries;
}

function buildCssVarEntry(
    docEntry: DocEntry,
    order: number,
    root: Root,
    lookup: VarLookup,
    docsPages: ReadonlySet<string>,
): CssVarEntry {
    // shorthand
    const decl = docEntry.nodes[0] as Declaration;
    const resolved = resolveVarReferences(decl.value, lookup);

    // all done
    return {
        name: docEntry.name,
        description: docEntry.doc.description,
        type: getVarType(docEntry),
        value: decl.value,
        resolvedValue: resolved.value,
        color: findColorId(decl.value, lookup),
        order,
        docsPage: findDocsPage(decl, root, docsPages),
        usedOnPages: [],
        usesVars: [],
        usedByVars: [],
        usedByClasses: [],
        setByClasses: [],
        usedByElements: [],
        setByElements: [],
        usedByDevices: [],
        setByDevices: [],
    };
}

function getVarType(docEntry: DocEntry): VarType {
    // shorthand
    const type = findTag(docEntry.doc, "type")?.text;

    // robustness
    if (type === undefined || !isVarType(type)) {
        throw new Error(docEntry.name + " has no valid @type");
    }

    // all done
    return type;
}

/**
 * follows a value such as `var(--imprint-color)` to the named color behind it
 */
function findColorId(value: string, lookup: VarLookup): string | undefined {
    const visited = new Set<string>();
    let name = SINGLE_VAR_REFERENCE.exec(value)?.[1];

    while (name !== undefined && !visited.has(name)) {
        const colorId = getColorKey(name);
        if (colorId !== undefined) {
            return colorId;
        }

        // `visited` stops two variables that refer to each other from looping forever
        visited.add(name);
        const nextValue = lookup(name) ?? "";
        name = SINGLE_VAR_REFERENCE.exec(nextValue)?.[1];
    }

    // all done
    return undefined;
}

function addVarLinks(entries: Map<string, CssVarEntry>) {
    // sorted, to put each list of links in alphabetical order
    const ids = [ ...entries.keys() ].sort();

    for (const id of ids) {
        const entry = entries.get(id)!;
        const references = findAllVarReferences(entry.value);
        const referencedIds = new Set(references.map((reference) => getCssVarId(reference.name)));

        for (const referencedId of [ ...referencedIds ].sort()) {
            const referencedEntry = entries.get(referencedId);

            // colors and sizes are not in this collection
            if (referencedEntry !== undefined) {
                entry.usesVars.push(referencedId);
                referencedEntry.usedByVars.push(id);
            }
        }
    }
}

function addPageLinks(entries: Map<string, CssVarEntry>, root: Root, docsPages: ReadonlySet<string>) {
    const pagesById = new Map<string, Set<string>>();

    // note each page that uses each variable
    const addPage = (name: string, node: Node) => {
        const page = findDocsPage(node, root, docsPages);
        if (page === undefined) {
            return;
        }

        const id = getCssVarId(name);
        const pages = pagesById.get(id) ?? new Set<string>();
        pages.add(page);
        pagesById.set(id, pages);
    };

    root.walkDecls((decl) => {
        const references = findAllVarReferences(decl.value);
        references.forEach((reference) => addPage(reference.name, decl));
    });

    root.walkAtRules("apply", (atRule) => {
        const names = atRule.params.match(APPLIED_VAR) ?? [];
        names.forEach((name) => addPage(name, atRule));
    });

    // put each list of pages in alphabetical order
    for (const [ id, entry ] of entries) {
        const pages = pagesById.get(id) ?? new Set<string>();
        entry.usedOnPages = [ ...pages ].sort();
    }
}
