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

import fs from "node:fs";
import path from "node:path";
import postcss, { type AtRule, type Root } from "postcss";

const LOCAL_IMPORT = /^["'](\.{1,2}\/[^"']+)["']$/;

/**
 * parses the given CSS file, inlining any `@import` of a relative path
 *
 * imports of packages (e.g. `@import "tailwindcss"`) are left in place
 */
export function loadStylesheet(entryFile: string): Root {
    return loadFile(path.resolve(entryFile), []);
}

export function parseStylesheet(css: string, file: string): Root {
    return postcss.parse(css, { from: path.resolve(file) });
}

function loadFile(file: string, importChain: string[]): Root {
    if (importChain.includes(file)) {
        throw new Error("circular @import: " + [ ...importChain, file ].join(" -> "));
    }

    const root = parseStylesheet(fs.readFileSync(file, "utf8"), file);
    root.walkAtRules("import", (atRule) => inlineImport(atRule, file, [ ...importChain, file ]));
    return root;
}

function inlineImport(atRule: AtRule, file: string, importChain: string[]) {
    const match = LOCAL_IMPORT.exec(atRule.params.trim());
    if (match === null) {
        return;
    }

    const imported = loadFile(path.resolve(path.dirname(file), match[1]), importChain);
    atRule.replaceWith(imported.nodes);
}
