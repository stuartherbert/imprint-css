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

import type { AtRule, ChildNode, Rule } from "postcss";

const INDENT = "    ";

/**
 * formats a rule, or an `@utility`, as CSS for people to read
 *
 * comments are left out, and an `@utility` is written as the class that it creates
 */
export function formatCss(node: Rule | AtRule): string {
    return formatNode(node, 0);
}

/**
 * gets a rule's selectors as a single line, whatever its layout in the stylesheet
 */
export function getSelectorText(node: Rule | AtRule): string {
    // special case: an `@utility` creates a class
    if (node.type === "atrule") {
        return "." + node.params.trim();
    }

    // general case
    return node.selectors.map(normaliseWhitespace).join(", ");
}

function formatSelectors(rule: Rule, indent: string): string {
    return rule.selectors.map(normaliseWhitespace).join(",\n" + indent);
}

function normaliseWhitespace(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}

function formatNode(node: ChildNode, depth: number): string {
    // shorthand
    const indent = INDENT.repeat(depth);

    switch (node.type) {
        case "decl": {
            const value = normaliseWhitespace(node.value);
            return indent + node.prop + ": " + value + (node.important ? " !important" : "") + ";";
        }
        case "rule":
            return formatBlock(formatSelectors(node, indent), node, depth);
        case "atrule":
            return formatAtRule(node, depth);
        default:
            return "";
    }
}

function formatAtRule(atRule: AtRule, depth: number): string {
    // special case: a class that is written as a utility
    if (atRule.name === "utility") {
        return formatBlock(getSelectorText(atRule), atRule, depth);
    }

    // special case: an at-rule with no block, such as `@apply`
    const text = "@" + atRule.name + " " + atRule.params;
    if (atRule.nodes === undefined) {
        return INDENT.repeat(depth) + text + ";";
    }

    // general case
    return formatBlock(text, atRule, depth);
}

function formatBlock(heading: string, block: Rule | AtRule, depth: number): string {
    // shorthand
    const indent = INDENT.repeat(depth);
    const children = (block.nodes ?? []).filter((node) => node.type !== "comment");

    // put a blank line before each nested block
    const lines = children.map((node, index) => {
        const isBlock = "nodes" in node && node.nodes !== undefined;
        const gap = isBlock && index > 0 ? "\n" : "";
        return gap + formatNode(node, depth + 1);
    });

    // all done
    return [ indent + heading + " {", ...lines, indent + "}" ].join("\n");
}
