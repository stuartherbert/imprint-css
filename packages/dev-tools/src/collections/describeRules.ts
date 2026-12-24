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

import type { AtRule, Declaration, Rule } from "postcss";
import type { ClassDoc } from "../docs/collectClassDocs.ts";
import { formatCss } from "../stylesheet/formatCss.ts";
import type { CompiledClasses } from "../tailwind/compileClasses.ts";
import { expandRule } from "../tailwind/expandRule.ts";
import { findAllVarReferences } from "../vars/resolveVarReferences.ts";
import { getCssClassId } from "./getCssClassId.ts";
import { getCssVarId } from "./getCssVarId.ts";
import type { StyleRule } from "./StyleRule.type.ts";

/** e.g. the start of `:where(.imprint-modern) p.p--leader` */
const SCOPE = /^:where\(\.([\w-]+)\) /;

/** e.g. the end of `:not(pre) > code:where(.imprint-modern *)` */
const TRAILING_SCOPE = /:where\(\.([\w-]+) \*\)$/;

const APPLIED_VAR = /--[\w-]+/g;

export function findScope(nodes: Iterable<Rule | AtRule>): string | undefined {
    const selectors = [ ...nodes ].flatMap((node) => node.type === "rule" ? node.selectors : [ "" ]);
    const scopes = new Set(selectors.map((selector) => (SCOPE.exec(selector) ?? TRAILING_SCOPE.exec(selector))?.[1]));

    // the scope is only needed if every selector has it
    return scopes.size === 1 ? [ ...scopes ][0] : undefined;
}

/**
 * the same rule can be nested in more than one place, so this leaves out any repeats
 */
export function buildRules(nodes: Iterable<Rule | AtRule>, compiled: CompiledClasses): StyleRule[] {
    const rules = new Map<string, StyleRule>();

    for (const node of nodes) {
        const rule = buildRule(node, compiled);
        rules.set(rule.css, rule);
    }

    // all done
    return [ ...rules.values() ];
}

function buildRule(node: Rule | AtRule, compiled: CompiledClasses): StyleRule {
    let hasApply = false;
    node.walkAtRules("apply", () => { hasApply = true; });

    // all done
    return {
        css: formatCss(node),
        expandedCss: hasApply ? expandRule(node, compiled) : undefined,
    };
}

export function findUsedVars(nodes: Iterable<Rule | AtRule>): string[] {
    const ids = new Set<string>();

    for (const node of nodes) {
        node.walkDecls((decl) => {
            findAllVarReferences(decl.value).forEach((reference) => ids.add(getCssVarId(reference.name)));
        });
        node.walkAtRules("apply", (atRule) => {
            const names = atRule.params.match(APPLIED_VAR) ?? [];
            names.forEach((name) => ids.add(getCssVarId(name)));
        });
    }

    // all done
    return [ ...ids ].sort();
}

export function findSetVars(nodes: Iterable<Rule | AtRule>): string[] {
    const decls: Declaration[] = [];
    for (const node of nodes) {
        node.walkDecls(/^--/, (decl) => { decls.push(decl); });
    }

    // all done
    return [ ...new Set(decls.map((decl) => getCssVarId(decl.prop))) ].sort();
}

export function findAppliedClasses(nodes: Iterable<Rule | AtRule>, classDocs: Iterable<ClassDoc>): string[] {
    const names = [ ...classDocs ].map((classDoc) => classDoc.name);
    const ids = new Set<string>();

    for (const node of nodes) {
        node.walkAtRules("apply", (atRule) => {
            const appliedNames = atRule.params.split(/\s+/);
            for (const appliedName of appliedNames) {
                const family = names.find((name) => name.endsWith("-*") && appliedName.startsWith(name.slice(0, -1)));
                const name = names.includes(appliedName) ? appliedName : family;

                // anything else is one of Tailwind's own classes
                if (name !== undefined) {
                    ids.add(getCssClassId(name));
                }
            }
        });
    }

    // all done
    return [ ...ids ].sort();
}

/**
 * finds the type sizes behind classes such as `imprint-block-canon`
 */
export function findAppliedTypeSizes(nodes: Iterable<Rule | AtRule>, classDocs: Iterable<ClassDoc>): string[] {
    // shorthand
    const familyPrefixes = [ ...classDocs ]
        .filter((classDoc) => classDoc.kind === "family")
        .map((classDoc) => classDoc.name.replace(/\*$/, ""));
    const typeSizes = new Set<string>();

    for (const node of nodes) {
        node.walkAtRules("apply", (atRule) => {
            for (const appliedName of atRule.params.split(/\s+/)) {
                const prefix = familyPrefixes.find((familyPrefix) => appliedName.startsWith(familyPrefix));
                if (prefix !== undefined) {
                    typeSizes.add(appliedName.slice(prefix.length));
                }
            }
        });
    }

    // all done
    return [ ...typeSizes ].sort();
}
