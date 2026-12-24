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

import type { AtRule, Root } from "postcss";
import { collectDocs, type DocEntry } from "../docs/collectDocs.ts";
import { findTag } from "../docs/parseDocComment.ts";
import { describeScreenWidth } from "../tailwind/describeScreenWidth.ts";
import { parseCustomVariant } from "../tailwind/themeNamespaces.ts";
import { buildDefinitionLookup, collectCustomProperties } from "../vars/collectCustomProperties.ts";
import { resolveVarReferences } from "../vars/resolveVarReferences.ts";
import type { DeviceEntry, DeviceVar } from "./DeviceEntry.type.ts";
import { findDocsPage } from "./findDocsPage.ts";
import { getCssVarId } from "./getCssVarId.ts";

/**
 * builds an entry for each device group, keyed by its name
 *
 * the stylesheet must have passed `checkStylesheet()`
 */
export function buildDeviceEntries(root: Root, docsPages: ReadonlySet<string>): Map<string, DeviceEntry> {
    // shorthand
    const docs = collectDocs(root);
    const docEntries = docs.entries.filter((entry) => entry.kind === "variant");

    // our return value
    const entries = new Map<string, DeviceEntry>();

    // every device is defined in the same file, so their order is their position in this list
    docEntries.forEach((docEntry, index) => {
        const entry = buildDeviceEntry(docEntry, index + 1, root, docsPages);
        entries.set(entry.name, entry);
    });

    // all done
    return entries;
}

function buildDeviceEntry(docEntry: DocEntry, order: number, root: Root, docsPages: ReadonlySet<string>): DeviceEntry {
    // shorthand
    const atRule = docEntry.nodes[0] as AtRule;
    const variant = parseCustomVariant(atRule.params);
    const targetDevices = findTag(docEntry.doc, "targets")?.text;

    // robustness
    if (variant === undefined) {
        throw new Error("\"@custom-variant " + atRule.params + "\" is not a media query");
    }
    if (targetDevices === undefined) {
        throw new Error("the device group \"" + variant.name + "\" has no @targets");
    }

    // all done
    return {
        name: variant.name,
        mediaQuery: variant.mediaQuery,
        screenWidth: describeScreenWidth(variant.mediaQuery),
        targetDevices,
        order,
        docsPage: findDocsPage(atRule, root, docsPages),
        setsVars: findDeviceVars(variant.name, root),
    };
}

/**
 * finds the variables that are set inside `@variant` blocks for a device
 */
function findDeviceVars(deviceName: string, root: Root): DeviceVar[] {
    const properties = collectCustomProperties(root);
    const lookup = buildDefinitionLookup(properties);

    // our return value
    const deviceVars: DeviceVar[] = [];

    root.walkAtRules("variant", (atRule) => {
        if (atRule.params.trim() !== deviceName) {
            return;
        }

        atRule.walkDecls(/^--/, (decl) => {
            const resolved = resolveVarReferences(decl.value, lookup);
            deviceVars.push({ var: getCssVarId(decl.prop), value: decl.value, resolvedValue: resolved.value });
        });
    });

    // all done
    return deviceVars;
}
