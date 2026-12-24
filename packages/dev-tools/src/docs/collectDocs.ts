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

import type { ChildNode, Container, Node, Root } from "postcss";
import type { Problem } from "../check/Problem.type.ts";
import { getSourceLocation } from "../stylesheet/getSourceLocation.ts";
import type { DocComment } from "./DocComment.type.ts";
import { isDocComment, parseDocComment } from "./parseDocComment.ts";

export const GROUP_KINDS = [ "typography", "sizing", "colors", "component", "elements", "semantic", "semantic-fallbacks" ] as const;

const NAMELESS_GROUP_KINDS = new Set<string>([ "semantic-fallbacks" ]);

export type GroupKind = typeof GROUP_KINDS[number];

/** `classes` is a doc comment that only holds `@class` tags, for classes that have no rule of their own */
export type DocKind = GroupKind | "var" | "utility" | "variant" | "classes";

export interface DocEntry {
    kind: DocKind;
    name: string;
    doc: DocComment;
    nodes: ChildNode[];
}

export interface DocModel {
    entries: DocEntry[];
    documentedBy: Map<Node, DocEntry>;
    problems: Problem[];
}

/**
 * a doc comment with a group tag (`@component`, `@typography`, ...)
 * documents every following sibling up to the next doc comment; any
 * other doc comment documents only the node that follows it
 */
export function collectDocs(root: Root): DocModel {
    const model: DocModel = { entries: [], documentedBy: new Map(), problems: [] };

    collectFromContainer(root, model);
    root.walk((node) => {
        if ("nodes" in node && node.nodes !== undefined) {
            collectFromContainer(node, model);
        }
    });
    sortEntries(root, model);

    return model;
}

/**
 * puts the entries in the order that they are written, however deeply they are nested
 */
function sortEntries(root: Root, model: DocModel) {
    const positions = new Map<Node, number>();
    root.walkComments((comment) => { positions.set(comment, positions.size); });

    model.entries.sort((a, b) => positions.get(a.doc.node)! - positions.get(b.doc.node)!);
}

function collectFromContainer(container: Container, model: DocModel) {
    const children = container.nodes ?? [];
    let group: DocEntry | undefined;

    children.forEach((node, index) => {
        if (node.type === "comment") {
            if (!isDocComment(node)) {
                return;
            }
            group = undefined;
            const entry = interpretDocComment(parseDocComment(node), findNextNonComment(children, index), model);
            if (entry === undefined) {
                return;
            }

            model.entries.push(entry);
            if (GROUP_KINDS.includes(entry.kind as GroupKind)) {
                group = entry;
            }
            else {
                entry.nodes.forEach((documented) => model.documentedBy.set(documented, entry));
            }
            return;
        }

        if (group === undefined) {
            return;
        }

        group.nodes.push(node);
        model.documentedBy.set(node, group);
    });
}

const INLINE_TAG = /(?:^|\s)(@[a-z][\w-]*)/;

function interpretDocComment(doc: DocComment, next: ChildNode | undefined, model: DocModel): DocEntry | undefined {
    const inlineTag = [ doc.description, ...doc.tags.filter((tag) => tag.tag !== "example").map((tag) => tag.text) ]
        .map((text) => INLINE_TAG.exec(text)?.[1])
        .find((tag) => tag !== undefined);
    if (inlineTag !== undefined) {
        model.problems.push({
            rule: "tag-not-on-own-line",
            message: inlineTag + " must start on its own line",
            location: getSourceLocation(doc.node),
        });
    }

    const groupTags = doc.tags.filter((tag) => GROUP_KINDS.includes(tag.tag as GroupKind));

    if (groupTags.length > 1) {
        model.problems.push({
            rule: "conflicting-group-tags",
            message: "doc comment has more than one group tag: " + groupTags.map((tag) => "@" + tag.tag).join(", "),
            location: getSourceLocation(doc.node),
        });
        return undefined;
    }

    if (groupTags.length === 1) {
        const [ groupTag ] = groupTags;
        if (NAMELESS_GROUP_KINDS.has(groupTag.tag)) {
            return { kind: groupTag.tag as GroupKind, name: groupTag.tag, doc, nodes: [] };
        }
        if (groupTag.text.length === 0) {
            model.problems.push({
                rule: "missing-group-name",
                message: "@" + groupTag.tag + " needs a name",
                location: getSourceLocation(doc.node),
            });
            return undefined;
        }
        return { kind: groupTag.tag as GroupKind, name: groupTag.text.split(/\s+/)[0], doc, nodes: [] };
    }

    if (doc.tags.some((tag) => tag.tag === "class")) {
        return { kind: "classes", name: "classes", doc, nodes: [] };
    }

    if (next?.type === "decl" && next.prop.startsWith("--")) {
        return { kind: "var", name: next.prop, doc, nodes: [ next ] };
    }

    if (next?.type === "atrule" && next.name === "utility") {
        return { kind: "utility", name: next.params.trim(), doc, nodes: [ next ] };
    }

    if (next?.type === "atrule" && next.name === "custom-variant") {
        return { kind: "variant", name: next.params.trim().split(/\s+/)[0], doc, nodes: [ next ] };
    }

    model.problems.push({
        rule: "orphan-doc-comment",
        message: "doc comment has no group tag or @class tag, and is not followed by a custom property, @utility or @custom-variant",
        location: getSourceLocation(doc.node),
    });
    return undefined;
}

function findNextNonComment(children: ChildNode[], index: number): ChildNode | undefined {
    return children.slice(index + 1).find((node) => node.type !== "comment" || isDocComment(node));
}
