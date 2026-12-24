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

import postcss, { type AtRule, type Declaration, type Rule } from "postcss";
import { formatCss } from "../stylesheet/formatCss.ts";
import { foldCalc } from "../vars/foldCalc.ts";
import { resolveVarReferences, type VarLookup } from "../vars/resolveVarReferences.ts";
import type { CompiledClasses } from "./compileClasses.ts";

/**
 * gets a rule's CSS, with each `@apply` replaced by the CSS that it stands for
 */
export function expandRule(node: Rule | AtRule, compiled: CompiledClasses): string {
    const expanded = node.clone();

    expanded.walkAtRules("apply", (atRule) => {
        const appliedRule = compiled.applied.get(atRule.params);

        // robustness
        if (appliedRule === undefined) {
            throw new Error("\"@apply " + atRule.params + "\" has not been compiled");
        }

        atRule.replaceWith(appliedRule.clone().nodes);
    });

    // all done
    simplifyRules(expanded, compiled.lookUpThemeValue);
    return formatCss(expanded);
}

/**
 * gets the CSS that Tailwind outputs for a utility class
 */
export function expandUtility(name: string, compiled: CompiledClasses): string {
    // shorthand
    const rule = compiled.utilities.get(name);

    // robustness
    if (rule === undefined) {
        throw new Error("the utility \"" + name + "\" has not been compiled");
    }

    // all done
    const expanded = rule.clone();
    simplifyRules(expanded, compiled.lookUpThemeValue);
    return formatCss(expanded);
}

function simplifyRules(node: Rule | AtRule, lookUpThemeValue: VarLookup) {
    simplifyRule(node, lookUpThemeValue);
    node.walkRules((nested) => simplifyRule(nested, lookUpThemeValue));
}

/**
 * replaces Tailwind's internal variables with their values, and removes what is left over
 */
function simplifyRule(rule: Rule | AtRule, lookUpThemeValue: VarLookup) {
    // shorthand
    const decls = (rule.nodes ?? []).filter((node): node is Declaration => node.type === "decl");
    const internalDecls = decls.filter((decl) => decl.prop.startsWith("--tw-"));
    const internalValues = new Map(internalDecls.map((decl) => [ decl.prop, decl.value ]));
    const lookUpValue: VarLookup = (name) => name.startsWith("--tw-") ? internalValues.get(name) : lookUpThemeValue(name);

    // remove the internal variables, and the `@supports` blocks that only change them
    internalDecls.forEach((decl) => decl.remove());
    rule.each((node) => {
        if (node.type === "atrule" && node.name === "supports") {
            node.remove();
        }
    });

    // replace the variables that are left
    const finalDecls = decls.filter((decl) => !decl.prop.startsWith("--tw-"));
    for (const decl of finalDecls) {
        const parts = postcss.list.comma(decl.value)
            .map((part) => resolveVarReferences(part, lookUpValue).value)
            .filter((part) => !part.startsWith("var(--tw-"));
        decl.value = foldCalc(parts.join(", "));
    }

    // remove each declaration that a later one replaces
    const seen = new Set<string>();
    for (const decl of finalDecls.reverse()) {
        if (seen.has(decl.prop)) {
            decl.remove();
        }
        seen.add(decl.prop);
    }
}
