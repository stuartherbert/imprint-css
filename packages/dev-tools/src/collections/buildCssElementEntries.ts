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

import type { Root, Rule } from "postcss";
import { collectClassDocs } from "../docs/collectClassDocs.ts";
import { collectDocs } from "../docs/collectDocs.ts";
import { collectElementDocs } from "../docs/collectElementDocs.ts";
import { findStyledElement } from "../stylesheet/findStyledElement.ts";
import type { CompiledClasses } from "../tailwind/compileClasses.ts";
import type { CssElementEntry } from "./CssElementEntry.type.ts";
import { buildRules, findAppliedClasses, findAppliedTypeSizes, findScope, findSetVars, findUsedVars } from "./describeRules.ts";
import { findDocsPage } from "./findDocsPage.ts";

/**
 * builds an entry for each HTML element that has a style, keyed by its name
 *
 * the stylesheet must have passed `checkStylesheet()`
 */
export function buildCssElementEntries(
    root: Root,
    compiled: CompiledClasses,
    docsPages: ReadonlySet<string>,
): Map<string, CssElementEntry> {
    // shorthand
    const docs = collectDocs(root);
    const classDocs = collectClassDocs(docs);

    // our return value
    const entries = new Map<string, CssElementEntry>();

    // describe each element
    const countByFile = new Map<string | undefined, number>();
    for (const elementDoc of collectElementDocs(docs)) {
        const file = elementDoc.entry.doc.node.source?.input.file;
        const order = (countByFile.get(file) ?? 0) + 1;
        countByFile.set(file, order);

        const rules = findElementRules(elementDoc.name, root);
        entries.set(elementDoc.name, {
            name: elementDoc.name,
            description: elementDoc.description,
            order,
            docsPage: findDocsPage(elementDoc.entry.doc.node, root, docsPages),
            onlyInside: findScope(rules),
            rules: buildRules(rules, compiled),
            usesVars: findUsedVars(rules),
            setsVars: findSetVars(rules),
            appliesClasses: findAppliedClasses(rules, classDocs),
            usesTypeSizes: findAppliedTypeSizes(rules, classDocs),
        });
    }

    // all done
    return entries;
}

/**
 * finds the rules that style an element, leaving out any that are nested inside another rule
 */
function findElementRules(name: string, root: Root): Rule[] {
    const rules: Rule[] = [];
    root.walkRules((rule) => {
        const isNested = rule.parent?.type === "rule";
        if (!isNested && rule.selectors.some((selector) => findStyledElement(selector) === name)) {
            rules.push(rule);
        }
    });

    // all done
    return rules;
}
