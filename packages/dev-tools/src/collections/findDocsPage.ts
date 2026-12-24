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

import path from "node:path";
import type { Node, Root } from "postcss";

/**
 * finds the ID of the docs page that covers the CSS file that a node is in
 *
 * each CSS file is named after the docs page that covers it
 */
export function findDocsPage(node: Node, root: Root, docsPages: ReadonlySet<string>): string | undefined {
    // shorthand
    const entryFile = root.source?.input.file;
    const file = node.source?.input.file;

    // robustness
    if (entryFile === undefined || file === undefined) {
        throw new Error("a \"" + node.type + "\" node was not loaded from a file");
    }

    // work out the page's ID; a folder's `index` page is named after the folder
    const cssFile = path.relative(path.dirname(entryFile), file);
    const page = cssFile
        .split(path.sep)
        .join("/")
        .replace(/\.css$/, "")
        .replace(/\/index$/, "");

    // all done
    return docsPages.has(page) ? page : undefined;
}
