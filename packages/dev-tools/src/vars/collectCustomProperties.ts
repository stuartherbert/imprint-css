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

import type { AtRule, Declaration, Node, Root } from "postcss";
import { getAncestors } from "../stylesheet/getAncestors.ts";

const CONDITIONAL_AT_RULES = new Set([ "media", "supports", "container", "variant", "custom-variant", "utility" ]);

export type DefinitionContext = "theme" | "root" | "override";

export interface CustomProperties {
    /** declarations in `@theme`, or in a top-level rule whose selectors include `:root`, in source order */
    definitions: Map<string, Declaration[]>;

    /** declarations that change a property in a narrower context */
    overrides: Declaration[];
}

export function collectCustomProperties(root: Root): CustomProperties {
    const definitions = new Map<string, Declaration[]>();
    const overrides: Declaration[] = [];

    root.walkDecls(/^--/, (decl) => {
        if (determineDefinitionContext(decl) === "override") {
            overrides.push(decl);
            return;
        }

        definitions.set(decl.prop, [ ...(definitions.get(decl.prop) ?? []), decl ]);
    });

    return { definitions, overrides };
}

export function determineDefinitionContext(decl: Declaration): DefinitionContext {
    const parent = decl.parent;

    if (parent?.type === "atrule" && (parent as AtRule).name === "theme") {
        return "theme";
    }

    if (parent?.type === "rule" && parent.selectors.includes(":root") && !hasConditionalAncestor(parent)) {
        return "root";
    }

    return "override";
}

export function hasConditionalAncestor(node: Node): boolean {
    return getAncestors(node).some((parent) => parent.type === "atrule" && CONDITIONAL_AT_RULES.has(parent.name));
}

export function buildDefinitionLookup(properties: CustomProperties): (name: string) => string | undefined {
    return (name) => properties.definitions.get(name)?.at(-1)?.value;
}
