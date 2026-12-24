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

import type { Declaration, Root } from "postcss";
import { collectDocs, type DocEntry } from "../docs/collectDocs.ts";
import { findTag } from "../docs/parseDocComment.ts";
import { getTypographyProperties } from "../tailwind/themeNamespaces.ts";
import { buildDefinitionLookup, collectCustomProperties } from "../vars/collectCustomProperties.ts";
import { resolveVarReferences, type VarLookup } from "../vars/resolveVarReferences.ts";
import { findDocsPage } from "./findDocsPage.ts";
import type { TypeSizeEntry } from "./TypeSizeEntry.type.ts";

/**
 * builds an entry for each type size, keyed by its name
 *
 * the stylesheet must have passed `checkStylesheet()`
 */
export function buildTypeSizeEntries(root: Root, docsPages: ReadonlySet<string>): Map<string, TypeSizeEntry> {
    // shorthand
    const docs = collectDocs(root);
    const properties = collectCustomProperties(root);
    const lookup = buildDefinitionLookup(properties);
    const docEntries = docs.entries.filter((entry) => entry.kind === "typography");

    // our return value
    const entries = new Map<string, TypeSizeEntry>();

    // every type size is defined in the same file, so their order is their position in this list
    docEntries.forEach((docEntry, index) => {
        const entry = buildTypeSizeEntry(docEntry, index + 1, root, lookup, docsPages);
        entries.set(entry.name, entry);
    });

    // all done
    return entries;
}

function buildTypeSizeEntry(
    docEntry: DocEntry,
    order: number,
    root: Root,
    lookup: VarLookup,
    docsPages: ReadonlySet<string>,
): TypeSizeEntry {
    // shorthand
    const decls = docEntry.nodes.filter((node): node is Declaration => node.type === "decl");
    const values = new Map(decls.map((decl) => [ decl.prop, resolveVarReferences(decl.value, lookup).value ]));
    const properties = getTypographyProperties(docEntry.name);
    const purpose = findTag(docEntry.doc, "purpose")?.text;
    const fontSize = values.get(properties.fontSize);

    // robustness
    if (purpose === undefined) {
        throw new Error("the type size \"" + docEntry.name + "\" has no @purpose");
    }
    if (fontSize === undefined) {
        throw new Error("the type size \"" + docEntry.name + "\" has no " + properties.fontSize);
    }

    // all done
    return {
        name: docEntry.name,
        purpose,
        order,
        docsPage: findDocsPage(docEntry.doc.node, root, docsPages),
        fontSize,
        lineHeight: values.get(properties.lineHeight),
        fontWeight: values.get(properties.fontWeight),
        marginBottom: values.get(properties.marginBottom),
        nestedMarginTop: values.get(properties.nestedMarginTop),
        themeVars: decls.map((decl) => ({ name: decl.prop, value: decl.value })),
        usedByClasses: [],
        usedByElements: [],
    };
}
