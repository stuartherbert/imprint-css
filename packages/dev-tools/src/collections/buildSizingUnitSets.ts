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

import type { Root } from "postcss";
import { collectDocs } from "../docs/collectDocs.ts";
import { getRpxKey } from "../tailwind/themeNamespaces.ts";

/**
 * builds a list of sizes for each `@sizing` group, keyed by the group's name
 *
 * each list gives the value of each size, such as `4rpx` and `0.25rem`
 */
export function buildSizingUnitSets(root: Root): Map<string, Record<string, string>> {
    // shorthand
    const docs = collectDocs(root);
    const docEntries = docs.entries.filter((entry) => entry.kind === "sizing");

    // our return value
    const sets = new Map<string, Record<string, string>>();

    for (const docEntry of docEntries) {
        const sizes: Record<string, string> = {};

        // the same sizes are written once for each of Tailwind's scales, with the same values
        for (const node of docEntry.nodes) {
            const name = node.type === "decl" ? getRpxKey(node.prop) : undefined;
            if (node.type === "decl" && name !== undefined) {
                sizes[name] = node.value;
            }
        }

        sets.set(docEntry.name, sizes);
    }

    // all done
    return sets;
}
