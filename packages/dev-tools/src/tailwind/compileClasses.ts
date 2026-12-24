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

import { compile } from "@tailwindcss/node";
import path from "node:path";
import postcss, { type Root, type Rule } from "postcss";
import type { VarLookup } from "../vars/resolveVarReferences.ts";

export interface CompiledClasses {
    /** what Tailwind outputs for each utility class, keyed by its name */
    utilities: ReadonlyMap<string, Rule>;

    /** what Tailwind replaces each `@apply` with, keyed by the text after `@apply` */
    applied: ReadonlyMap<string, Rule>;

    lookUpThemeValue: VarLookup;
}

const APPLIED_CLASS = "imprintcss-dev-tools-applied-";

/**
 * asks Tailwind for the CSS of some utility classes, and of every `@apply` in a stylesheet
 *
 * Tailwind is loaded from the package that the stylesheet belongs to
 */
export async function compileClasses(root: Root, utilityNames: ReadonlySet<string>): Promise<CompiledClasses> {
    // shorthand
    const file = root.source?.input.file;
    const appliedParams = findAppliedParams(root);

    // robustness
    if (file === undefined) {
        throw new Error("cannot compile a stylesheet that was not loaded from a file");
    }

    // put each `@apply` in a rule of its own, to get back only what it adds
    const appliedRules = appliedParams.map((params, index) => "." + APPLIED_CLASS + index + " { @apply " + params + "; }");
    const source = [
        "@import \"tailwindcss\" source(none);",
        "@import \"./" + path.basename(file) + "\";",
        ...appliedRules,
    ].join("\n");

    // compile the stylesheet
    const compiler = await compile(source, { base: path.dirname(file), onDependency: () => undefined });
    const css = compiler.build([ ...utilityNames ]);
    const compiled = postcss.parse(css);

    // all done
    return {
        utilities: new Map([ ...utilityNames ].map((name) => [ name, findCompiledRule(compiled, "." + name) ])),
        applied: new Map(appliedParams.map((params, index) => [ params, findCompiledRule(compiled, "." + APPLIED_CLASS + index) ])),
        lookUpThemeValue: buildThemeLookup(compiled),
    };
}

function findAppliedParams(root: Root): string[] {
    const params = new Set<string>();
    root.walkAtRules("apply", (atRule) => { params.add(atRule.params); });

    // all done
    return [ ...params ];
}

function findCompiledRule(compiled: Root, selector: string): Rule {
    let found: Rule | undefined;
    compiled.walkRules((rule) => {
        if (rule.selector === selector) {
            found = rule;
        }
    });

    // robustness
    if (found === undefined) {
        throw new Error("Tailwind did not output a rule for \"" + selector + "\"");
    }

    // all done
    return found;
}

function buildThemeLookup(compiled: Root): VarLookup {
    const themeValues = new Map<string, string>();
    compiled.walkAtRules("layer", (layer) => {
        if (layer.params === "theme") {
            layer.walkDecls((decl) => { themeValues.set(decl.prop, decl.value); });
        }
    });

    // colors are easier to recognise by their names than by their values
    return (name) => name.startsWith("--color-") ? undefined : themeValues.get(name);
}
