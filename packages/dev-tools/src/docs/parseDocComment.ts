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

import { parse } from "comment-parser";
import type { ChildNode, Comment } from "postcss";
import type { DocComment, DocTag } from "./DocComment.type.ts";

const PRESERVE_LAYOUT_TAGS = new Set([ "example" ]);

/**
 * a doc comment is a `/** ... *\/` comment; plain `/* ... *\/` comments
 * are ignored by the doc tooling
 */
export function isDocComment(node: ChildNode | undefined): node is Comment {
    return node?.type === "comment" && node.text.startsWith("*");
}

export function parseDocComment(node: Comment): DocComment {
    const source = "/*" + (node.raws.left ?? "") + node.text + (node.raws.right ?? "") + "*/";
    const [ block ] = parse(source, { spacing: "preserve" });

    return {
        node,
        description: normaliseProse(block?.description ?? ""),
        tags: (block?.tags ?? []).map((tag): DocTag => {
            const text = [ tag.name, tag.description ].filter((part) => part.length > 0).join(" ");
            return {
                tag: tag.tag,
                text: PRESERVE_LAYOUT_TAGS.has(tag.tag) ? text.trim() : normaliseProse(text),
            };
        }),
    };
}

export function findTag(doc: DocComment, tagName: string): DocTag | undefined {
    return doc.tags.find((tag) => tag.tag === tagName);
}

export function findTags(doc: DocComment, tagName: string): DocTag[] {
    return doc.tags.filter((tag) => tag.tag === tagName);
}

function normaliseProse(text: string): string {
    return text
        .trim()
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
        .join("\n\n");
}
