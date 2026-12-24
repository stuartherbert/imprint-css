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

import { findAllVarReferences } from "../vars/resolveVarReferences.ts";
import type { CssClassEntry } from "./CssClassEntry.type.ts";
import type { CssElementEntry } from "./CssElementEntry.type.ts";
import type { CssVarEntry } from "./CssVarEntry.type.ts";
import type { DeviceEntry } from "./DeviceEntry.type.ts";
import { getCssVarId } from "./getCssVarId.ts";
import type { TypeSizeEntry } from "./TypeSizeEntry.type.ts";

export interface Collections {
    cssClasses: Map<string, CssClassEntry>;
    cssElements: Map<string, CssElementEntry>;
    cssVars: Map<string, CssVarEntry>;
    devices: Map<string, DeviceEntry>;
    typeSizes: Map<string, TypeSizeEntry>;
}

/**
 * records each link between two collections on both of the entries that it joins
 */
export function linkCollections(collections: Collections) {
    linkClasses(collections);
    linkElements(collections);
    linkDevices(collections);
}

function linkClasses({ cssClasses, cssVars, typeSizes }: Collections) {
    // sorted, to put each list of links in alphabetical order
    const classIds = [ ...cssClasses.keys() ].sort();

    for (const classId of classIds) {
        const entry = cssClasses.get(classId)!;
        removeUndocumentedVars(entry, cssVars);

        entry.usesVars.forEach((id) => cssVars.get(id)!.usedByClasses.push(classId));
        entry.setsVars.forEach((id) => cssVars.get(id)!.setByClasses.push(classId));
        entry.usesTypeSizes.forEach((id) => typeSizes.get(id)!.usedByClasses.push(classId));
    }
}

function linkElements({ cssClasses, cssElements, cssVars, typeSizes }: Collections) {
    // sorted, to put each list of links in alphabetical order
    const elementIds = [ ...cssElements.keys() ].sort();

    for (const elementId of elementIds) {
        const entry = cssElements.get(elementId)!;
        removeUndocumentedVars(entry, cssVars);

        entry.usesVars.forEach((id) => cssVars.get(id)!.usedByElements.push(elementId));
        entry.setsVars.forEach((id) => cssVars.get(id)!.setByElements.push(elementId));
        entry.appliesClasses.forEach((id) => cssClasses.get(id)!.appliedByElements.push(elementId));
        entry.usesTypeSizes.forEach((id) => typeSizes.get(id)!.usedByElements.push(elementId));
    }
}

/**
 * device groups are already in the order that they are written
 */
function linkDevices({ cssVars, devices }: Collections) {
    for (const [ deviceId, entry ] of devices) {
        for (const deviceVar of entry.setsVars) {
            const varEntry = cssVars.get(deviceVar.var);

            // robustness
            if (varEntry === undefined) {
                throw new Error("the device group \"" + deviceId + "\" sets --" + deviceVar.var + ", which has no entry");
            }

            varEntry.setByDevices.push(deviceId);

            const references = findAllVarReferences(deviceVar.value);
            references.forEach((reference) => cssVars.get(getCssVarId(reference.name))?.usedByDevices.push(deviceId));
        }
    }
}

/**
 * rules can also use colors and sizes, which are not in the `CssVars` collection
 */
function removeUndocumentedVars(entry: CssClassEntry | CssElementEntry, cssVars: ReadonlyMap<string, CssVarEntry>) {
    entry.usesVars = entry.usesVars.filter((id) => cssVars.has(id));
    entry.setsVars = entry.setsVars.filter((id) => cssVars.has(id));
}
