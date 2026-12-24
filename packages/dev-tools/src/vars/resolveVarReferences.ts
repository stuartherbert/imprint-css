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

export interface VarReference {
    name: string;
    fallback?: string;
    start: number;
    end: number;
}

export interface ResolvedValue {
    value: string;
    unresolved: string[];
}

export type VarLookup = (name: string) => string | undefined;

/**
 * finds the top-level `var()` references in a CSS value; references
 * nested inside a fallback are not included
 */
export function findVarReferences(value: string): VarReference[] {
    const references: VarReference[] = [];
    let start = value.indexOf("var(");

    while (start !== -1) {
        if (start > 0 && /[\w-]/.test(value[start - 1])) {
            start = value.indexOf("var(", start + 4);
            continue;
        }

        const close = findClosingParen(value, start + 3);
        if (close === -1) {
            break;
        }

        const inner = value.slice(start + 4, close);
        const comma = findTopLevelComma(inner);
        references.push({
            name: (comma === -1 ? inner : inner.slice(0, comma)).trim(),
            fallback: comma === -1 ? undefined : inner.slice(comma + 1).trim(),
            start,
            end: close + 1,
        });

        start = value.indexOf("var(", close + 1);
    }

    return references;
}

export function findAllVarReferences(value: string): VarReference[] {
    return findVarReferences(value).flatMap((reference) => [
        reference,
        ...(reference.fallback === undefined ? [] : findAllVarReferences(reference.fallback)),
    ]);
}

export function resolveVarReferences(
    value: string,
    lookup: VarLookup,
    resolving: string[] = [],
): ResolvedValue {
    const unresolved: string[] = [];
    let result = value;

    for (const reference of findVarReferences(value).reverse()) {
        let replacement: string | undefined;
        const definition = resolving.includes(reference.name) ? undefined : lookup(reference.name);

        if (definition !== undefined) {
            const resolved = resolveVarReferences(definition, lookup, [ ...resolving, reference.name ]);
            unresolved.push(...resolved.unresolved);
            replacement = resolved.value;
        }
        else if (reference.fallback !== undefined) {
            const resolved = resolveVarReferences(reference.fallback, lookup, resolving);
            unresolved.push(...resolved.unresolved);
            replacement = resolved.value;
        }
        else {
            unresolved.push(reference.name);
        }

        if (replacement !== undefined) {
            result = result.slice(0, reference.start) + replacement + result.slice(reference.end);
        }
    }

    return { value: result, unresolved: unresolved.reverse() };
}

export function findClosingParen(value: string, openIndex: number): number {
    let depth = 0;
    for (let i = openIndex; i < value.length; i++) {
        if (value[i] === "(") {
            depth++;
        }
        else if (value[i] === ")") {
            depth--;
            if (depth === 0) {
                return i;
            }
        }
    }
    return -1;
}

function findTopLevelComma(value: string): number {
    let depth = 0;
    for (let i = 0; i < value.length; i++) {
        if (value[i] === "(") {
            depth++;
        }
        else if (value[i] === ")") {
            depth--;
        }
        else if (value[i] === "," && depth === 0) {
            return i;
        }
    }
    return -1;
}
