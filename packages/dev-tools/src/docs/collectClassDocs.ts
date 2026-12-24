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

import type { DocEntry, DocModel } from "./collectDocs.ts";
import { findTags } from "./parseDocComment.ts";
import { splitNameAndDescription } from "./splitNameAndDescription.ts";

/**
 * - `component`: a building block, such as `imprint-panel`
 * - `semantic`: changes the values of the semantic variables, such as `--imprint-primary`
 * - `utility`: a Tailwind utility, such as `imprint-pre`
 * - `family`: a group of utilities, one for each type size, such as `imprint-block-*`
 * - `style`: any other class, such as `table-grid`
 */
export type ClassKind = "component" | "semantic" | "utility" | "family" | "style";

export interface ClassModifier {
    name: string;
    description: string;
}

export interface ClassDoc {
    name: string;
    kind: ClassKind;
    description: string;
    examples: string[];
    modifiers: ClassModifier[];

    /** the doc comment that describes the class, and what it documents */
    entry: DocEntry;
}

/**
 * finds the description of every class, in the order they are written
 */
export function collectClassDocs(docs: DocModel): ClassDoc[] {
    return docs.entries.flatMap((entry) => {
        const ownDocs = getOwnClassDocs(entry);
        const taggedDocs = getTaggedClassDocs(entry);
        return [ ...ownDocs, ...taggedDocs ];
    });
}

/**
 * gets the class that the doc comment as a whole describes, if there is one
 */
function getOwnClassDocs(entry: DocEntry): ClassDoc[] {
    // shorthand
    const description = entry.doc.description;
    const examples = findTags(entry.doc, "example").map((tag) => tag.text);
    const modifiers = findTags(entry.doc, "modifier").map((tag) => splitNameAndDescription(tag.text));

    switch (entry.kind) {
        case "component":
            return [ { name: "imprint-" + entry.name, kind: "component", description, examples, modifiers, entry } ];
        case "semantic":
            return [ { name: "--imprint-" + entry.name, kind: "semantic", description, examples, modifiers, entry } ];
        case "utility":
            return [ { name: entry.name, kind: entry.name.endsWith("-*") ? "family" : "utility", description, examples, modifiers, entry } ];
        default:
            return [];
    }
}

/**
 * gets the classes that the doc comment describes with `@class` tags
 */
function getTaggedClassDocs(entry: DocEntry): ClassDoc[] {
    return findTags(entry.doc, "class").map((tag) => {
        const { name, description } = splitNameAndDescription(tag.text);
        return { name, kind: "style", description, examples: [], modifiers: [], entry };
    });
}
