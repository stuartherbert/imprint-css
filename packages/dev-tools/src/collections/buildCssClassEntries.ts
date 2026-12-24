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

import type { AtRule, Root, Rule } from "postcss";
import { collectClassDocs, type ClassDoc } from "../docs/collectClassDocs.ts";
import { collectDocs } from "../docs/collectDocs.ts";
import { findStyledClassNames } from "../stylesheet/findClassNames.ts";
import { getAncestors } from "../stylesheet/getAncestors.ts";
import type { CompiledClasses } from "../tailwind/compileClasses.ts";
import { expandUtility } from "../tailwind/expandRule.ts";
import type { CssClassEntry, CssClassMember } from "./CssClassEntry.type.ts";
import { buildRules, findAppliedClasses, findAppliedTypeSizes, findScope, findSetVars, findUsedVars } from "./describeRules.ts";
import { findDocsPage } from "./findDocsPage.ts";
import { getCssClassId } from "./getCssClassId.ts";

/**
 * builds an entry for each documented class, keyed by its ID
 *
 * the stylesheet must have passed `checkStylesheet()`
 */
export function buildCssClassEntries(
    root: Root,
    compiled: CompiledClasses,
    docsPages: ReadonlySet<string>,
): Map<string, CssClassEntry> {
    // shorthand
    const docs = collectDocs(root);
    const classDocs = collectClassDocs(docs);
    const typeSizes = docs.entries.filter((entry) => entry.kind === "typography").map((entry) => entry.name);

    // our return value
    const entries = new Map<string, CssClassEntry>();

    // describe each class on its own
    const countByFile = new Map<string | undefined, number>();
    for (const classDoc of classDocs) {
        const file = classDoc.entry.doc.node.source?.input.file;
        const order = (countByFile.get(file) ?? 0) + 1;
        countByFile.set(file, order);

        const nodes = findClassNodes(classDoc, root);
        const id = getCssClassId(classDoc.name);
        entries.set(id, {
            name: classDoc.name,
            kind: classDoc.kind,
            description: classDoc.description,
            order,
            docsPage: findDocsPage(classDoc.entry.doc.node, root, docsPages),
            onlyInside: findScope(nodes),
            examples: classDoc.examples,
            modifiers: classDoc.modifiers,
            rules: classDoc.kind === "family" ? [] : buildRules(nodes, compiled),
            members: classDoc.kind === "family" ? buildMembers(classDoc.name, typeSizes, compiled) : [],
            usesVars: findUsedVars(nodes),
            setsVars: findSetVars(nodes),
            appliesClasses: findAppliedClasses(nodes, classDocs),
            appliedByClasses: [],
            appliedByElements: [],
            usesTypeSizes: findAppliedTypeSizes(nodes, classDocs),
        });
    }

    // link each class back to the ones that apply it
    for (const [ id, entry ] of entries) {
        entry.appliesClasses.forEach((appliedId) => entries.get(appliedId)!.appliedByClasses.push(id));
    }
    entries.forEach((entry) => entry.appliedByClasses.sort());

    // all done
    return entries;
}

/**
 * finds every utility class that the entries need Tailwind to compile
 */
export function findUtilityNames(root: Root): Set<string> {
    // shorthand
    const docs = collectDocs(root);
    const typeSizes = docs.entries.filter((entry) => entry.kind === "typography").map((entry) => entry.name);
    const utilities = docs.entries.filter((entry) => entry.kind === "utility").map((entry) => entry.name);

    // all done
    return new Set(utilities.flatMap((name) => name.endsWith("-*") ? getMemberNames(name, typeSizes) : [ name ]));
}

function getMemberNames(familyName: string, typeSizes: Iterable<string>): string[] {
    return [ ...typeSizes ].map((typeSize) => familyName.replace(/\*$/, typeSize));
}

/**
 * finds the rules that give a class its styles, outermost first
 */
function findClassNodes(classDoc: ClassDoc, root: Root): (Rule | AtRule)[] {
    // special case: a utility has a single `@utility` rule
    if (classDoc.kind === "utility" || classDoc.kind === "family") {
        return classDoc.entry.nodes.filter((node): node is AtRule => node.type === "atrule");
    }

    // general case
    const nodes: Rule[] = [];
    root.walkRules((rule) => {
        const isStyled = findStyledClassNames(rule.selector).has(classDoc.name);
        const isInsideMatch = getAncestors(rule).some((ancestor) => nodes.includes(ancestor as Rule));

        if (isStyled && !isInsideMatch) {
            nodes.push(rule);
        }
    });

    // all done
    return nodes;
}

function buildMembers(familyName: string, typeSizes: Iterable<string>, compiled: CompiledClasses): CssClassMember[] {
    return getMemberNames(familyName, typeSizes).map((name) => ({ name, css: expandUtility(name, compiled) }));
}
