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

import { expect } from "chai";
import { describe, it } from "mocha";
import type { Comment } from "postcss";
import { parseStylesheet } from "../stylesheet/loadStylesheet.ts";
import { isDocComment, parseDocComment } from "./parseDocComment.ts";

const firstComment = (css: string) => parseStylesheet(css, "fixture.css").first as Comment;

describe("parseDocComment()", () => {
    it("treats only /** comments as doc comments", () => {
        expect(isDocComment(firstComment("/** doc */"))).to.equal(true);
        expect(isDocComment(firstComment("/* plain */"))).to.equal(false);
    });

    it("joins the description into paragraphs", () => {
        const doc = parseDocComment(firstComment(`/**
         * first line
         * still the first paragraph
         *
         * second paragraph
         */`));

        expect(doc.description).to.equal("first line still the first paragraph\n\nsecond paragraph");
    });

    it("keeps the whole text of each tag", () => {
        const doc = parseDocComment(firstComment(`/**
         * @component callout
         * @modifier --subtle uses a thinner border
         */`));

        expect(doc.tags).to.deep.equal([
            { tag: "component", text: "callout" },
            { tag: "modifier", text: "--subtle uses a thinner border" },
        ]);
    });

    it("keeps the layout of @example", () => {
        const doc = parseDocComment(firstComment(`/**
         * @example
         * <div class="imprint-callout">
         *     <p>hello</p>
         * </div>
         */`));

        expect(doc.tags[0].text).to.equal("<div class=\"imprint-callout\">\n    <p>hello</p>\n</div>");
    });
});
