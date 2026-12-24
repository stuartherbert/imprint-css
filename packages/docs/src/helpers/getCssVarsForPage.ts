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

import { getCollection, type CollectionEntry } from "astro:content";

/**
 * gets every CSS variable that a page covers, followed by any others that the styles on the page use
 *
 * each group is in the order that the variables are written in the CSS
 */
export async function getCssVarsForPage(url: URL): Promise<CollectionEntry<"CssVars">[]> {
    // shorthand; for example, `modern-typography/headings`
    const pageId = url.pathname.replace(/^\/|\/$|\.html$/g, "");
    const isCovered = ({ data }: CollectionEntry<"CssVars">) => data.docsPage?.id === pageId;
    const isUsed = ({ data }: CollectionEntry<"CssVars">) => data.usedOnPages.some((page) => page.id === pageId);
    const getPageId = ({ data }: CollectionEntry<"CssVars">) => data.docsPage?.id ?? "";

    const vars = await getCollection("CssVars", (entry) => isCovered(entry) || isUsed(entry));

    // robustness
    if (vars.length === 0) {
        throw new Error("there are no CSS variables for the page '" + pageId + "'");
    }

    // all done
    return vars.sort((a, b) => Number(isCovered(b)) - Number(isCovered(a))
        || getPageId(a).localeCompare(getPageId(b))
        || a.data.order - b.data.order);
}
