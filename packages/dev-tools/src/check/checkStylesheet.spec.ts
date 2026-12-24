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

import { expect } from "chai";
import { describe, it } from "mocha";
import { loadStylesheet, parseStylesheet } from "../stylesheet/loadStylesheet.ts";
import { checkStylesheet } from "./checkStylesheet.ts";

const rulesFor = (css: string) => checkStylesheet(parseStylesheet(css, "fixture.css")).map((problem) => problem.rule);

const doc = (...lines: string[]) => "/**\n" + lines.map((line) => " * " + line).join("\n") + "\n */";

const documentedVar = (name: string, value: string, type = "size") => `
    /**
     * a documented variable
     *
     * @type ${type}
     */
    ${name}: ${value};
`;

describe("checkStylesheet()", () => {
    it("accepts a fully documented stylesheet", () => {
        expect(checkStylesheet(loadStylesheet("src/_fixtures/good/index.css"))).to.deep.equal([]);
    });

    it("reports each problem in the broken fixture, with its location", () => {
        const problems = checkStylesheet(loadStylesheet("src/_fixtures/broken/index.css"));

        expect(problems.map((problem) => [ problem.location, problem.rule ])).to.deep.equal([
            [ "src/_fixtures/broken/index.css:8", "type-mismatch" ],
            [ "src/_fixtures/broken/index.css:10", "undocumented-custom-property" ],
            [ "src/_fixtures/broken/index.css:12", "unknown-type" ],
            [ "src/_fixtures/broken/index.css:31", "duplicate-custom-property" ],
            [ "src/_fixtures/broken/index.css:42", "undefined-custom-property" ],
        ]);
    });

    describe("custom properties", () => {
        it("requires a doc comment on each definition", () => {
            expect(rulesFor(":root { --imprint-x: 1px; }")).to.deep.equal([ "undocumented-custom-property" ]);
        });

        it("does not require doc comments on overrides", () => {
            expect(rulesFor(`
                :root { ${documentedVar("--imprint-x", "1px")} }
                @media (min-width: 100px) { :root { --imprint-x: 2px; } }
                @variant d { :root { --imprint-x: 3px; } }
            `)).to.deep.equal([]);
        });

        it("requires a @type tag", () => {
            expect(rulesFor(":root { /** a description */ --imprint-x: 1px; }")).to.deep.equal([ "missing-type" ]);
        });

        it("rejects unknown types", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "1px", "length")} }`)).to.deep.equal([ "unknown-type" ]);
        });

        it("requires a description", () => {
            expect(rulesFor(":root { /** @type size */ --imprint-x: 1px; }")).to.deep.equal([ "missing-description" ]);
        });

        it("checks the value against the type", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "imprint-inversion", "color")} }`)).to.deep.equal([ "type-mismatch" ]);
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "#222", "color")} }`)).to.deep.equal([]);
        });

        it("checks the type after resolving var() references", () => {
            expect(rulesFor(`:root {
                ${documentedVar("--imprint-a", "2px")}
                ${documentedVar("--imprint-b", "var(--imprint-a)", "color")}
            }`)).to.deep.equal([ "type-mismatch" ]);
        });

        it("accepts CSS-wide keywords for any type", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "inherit", "color")} }`)).to.deep.equal([]);
        });

        it("reports a definition that repeats an earlier one", () => {
            expect(rulesFor(`:root {
                ${documentedVar("--imprint-x", "1px")}
                ${documentedVar("--imprint-x", "1px")}
            }`)).to.deep.equal([ "duplicate-custom-property" ]);
        });

        it("reports an override that repeats an earlier one in the same context", () => {
            expect(rulesFor(`
                :root { ${documentedVar("--imprint-x", "1px")} }
                /**
                 * a component
                 *
                 * @component thing
                 */
                .imprint-thing { --imprint-x: 2px; --imprint-x: 3px; }
            `)).to.deep.equal([ "duplicate-custom-property" ]);
        });

        it("reports an override of a property that is never defined", () => {
            expect(rulesFor("@media (min-width: 100px) { :root { --imprint-x: 2px; } }")).to.deep.equal([ "override-without-definition" ]);
        });

        it("reports a doc comment placed on an override", () => {
            expect(rulesFor(`
                :root { ${documentedVar("--imprint-x", "1px")} }
                @media (min-width: 100px) { :root { ${documentedVar("--imprint-x", "2px")} } }
            `)).to.deep.equal([ "documented-override" ]);
        });
    });

    describe("var() references", () => {
        it("reports references to properties that are never defined", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "var(--imprint-missing)")} }`)).to.deep.equal([ "undefined-custom-property" ]);
        });

        it("accepts undefined references that have a fallback", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "var(--imprint-missing, 1px)")} }`)).to.deep.equal([]);
        });

        it("accepts Tailwind's own --tw-* properties", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "var(--tw-leading)")} }`)).to.deep.equal([]);
        });
    });

    describe("property values", () => {
        it("reports invalid values", () => {
            expect(rulesFor(doc("inline text", "@elements inline", "@element kbd styles keys") + " kbd { font-weight: light; }")).to.deep.equal([ "invalid-value" ]);
        });

        it("resolves var() references before checking", () => {
            expect(rulesFor(`
                :root { ${documentedVar("--imprint-x", "4px")} }
                ${doc("inline text", "@elements inline", "@element kbd styles keys")}
                kbd { color: var(--imprint-x); }
            `)).to.deep.equal([ "invalid-value" ]);
        });

        it("ignores properties it does not know", () => {
            expect(rulesFor(doc("inline text", "@elements inline", "@element kbd styles keys") + " kbd { made-up-property: anything; }")).to.deep.equal([]);
        });
    });

    describe("components", () => {
        const component = (tags: string, rules: string) => `
            /**
             * Applies a border to just the left side of your \`div\`.
             *
             * @component callout
             * ${tags}
             */
            ${rules}
        `;

        it("requires rules to be covered by a doc comment", () => {
            expect(rulesFor(".imprint-callout { color: red; }")).to.deep.equal([ "undocumented-rule" ]);
        });

        it("requires the rules to target the component's class", () => {
            expect(rulesFor(component("", ".imprint-callout { color: red; } .other { color: red; }"))).to.deep.equal([ "component-selector" ]);
        });

        it("requires each modifier to be documented", () => {
            expect(rulesFor(component("", ".imprint-callout.--subtle { color: red; }"))).to.deep.equal([ "undocumented-modifier" ]);
        });

        it("reports documented modifiers that no rule uses", () => {
            expect(rulesFor(component("@modifier --subtle thinner", ".imprint-callout { color: red; }"))).to.deep.equal([ "unused-modifier" ]);
        });

        it("requires a description", () => {
            expect(rulesFor("/** @component callout */ .imprint-callout { color: red; }")).to.deep.equal([ "missing-description" ]);
        });
    });

    describe("custom variants", () => {
        it("requires a doc comment", () => {
            expect(rulesFor("@custom-variant d (@media (min-width: 1025px));")).to.deep.equal([ "undocumented-custom-variant" ]);
        });

        it("requires a @targets tag", () => {
            expect(rulesFor("/** large tablets */ @custom-variant d (@media (min-width: 1025px));")).to.deep.equal([ "missing-targets" ]);
        });

        it("only supports the @media shorthand form", () => {
            expect(rulesFor("/** @targets hover */ @custom-variant d (&:hover);")).to.deep.equal([ "unsupported-variant" ]);
        });
    });

    describe("utilities", () => {
        it("requires a doc comment", () => {
            expect(rulesFor("@utility imprint-x-* { font-size: --value(--text-*); }")).to.deep.equal([ "undocumented-utility" ]);
        });
    });

    describe("theme groups", () => {
        it("requires @theme properties to be covered by a group", () => {
            expect(rulesFor("@theme { --text-canon: 2.5rem; }")).to.deep.equal([ "undocumented-custom-property" ]);
        });

        it("requires a @purpose for typography styles", () => {
            expect(rulesFor("@theme { /** @typography canon */ --text-canon: 2.5rem; }")).to.deep.equal([ "missing-purpose" ]);
        });

        it("only allows a typography style's own properties", () => {
            expect(rulesFor("@theme { " + doc("@typography canon", "@purpose titles") + " --text-canon: 2.5rem; --text-other: 1rem; }"))
                .to.deep.equal([ "unexpected-in-group" ]);
        });

        it("allows a typography style's margins", () => {
            expect(rulesFor("@theme { " + doc("@typography canon", "@purpose titles") + " --text-canon: 2.5rem; --imprint-margin-bottom-canon: 1rem; --imprint-nested-margin-top-canon: 2.5rem; }"))
                .to.deep.equal([]);
        });

        it("requires a font size for typography styles", () => {
            expect(rulesFor("@theme { " + doc("@typography canon", "@purpose titles") + " --font-weight-canon: 700; }")).to.deep.equal([ "missing-font-size" ]);
        });

        it("requires each rpx size to have the same value in every namespace", () => {
            expect(rulesFor("@theme { /** @sizing rootPixels */ --spacing-6rpx: 0.375rem; --text-6rpx: 6px; }")).to.deep.equal([ "inconsistent-sizing" ]);
        });
    });

    describe("semantic classes", () => {
        const semantic = (name: string, body = "--imprint-x: 2px;") => doc("a semantic class", "@semantic " + name) + " .--imprint-" + name + " { " + body + " }";
        const fallbacks = (...names: string[]) => doc("fallbacks", "@semantic-fallbacks")
            + " :where(" + names.map((name) => ".--imprint-" + name).join(", ") + ") { --imprint-x: 1px; }";
        const withRoot = (css: string) => `:root { ${documentedVar("--imprint-x", "1px")} } ` + css;

        it("accepts semantic classes that are all listed in the fallbacks rule", () => {
            expect(rulesFor(withRoot(fallbacks("info", "danger") + semantic("info") + semantic("danger")))).to.deep.equal([]);
        });

        it("reports a semantic class missing from the fallbacks rule", () => {
            expect(rulesFor(withRoot(fallbacks("info") + semantic("info") + semantic("danger")))).to.deep.equal([ "missing-semantic-fallbacks" ]);
        });

        it("reports a fallbacks rule that lists an unknown semantic class", () => {
            expect(rulesFor(withRoot(fallbacks("info", "typo") + semantic("info")))).to.deep.equal([ "unknown-semantic" ]);
        });

        it("does not want the fallbacks for a semantic class defined with :root", () => {
            const rootSemantic = doc("the default", "@semantic default") + ` :root, .--imprint-default { ${documentedVar("--imprint-x", "1px")} }`;

            expect(rulesFor(rootSemantic + fallbacks("info") + semantic("info"))).to.deep.equal([]);
            expect(rulesFor(rootSemantic + fallbacks("info", "default") + semantic("info"))).to.deep.equal([ "unneeded-semantic-fallbacks" ]);
        });

        it("requires the rule to target its semantic class", () => {
            expect(rulesFor(withRoot(doc("a semantic class", "@semantic info") + " .--imprint-other { --imprint-x: 2px; }"))).to.deep.equal([ "semantic-selector" ]);
        });

        it("only allows custom properties", () => {
            expect(rulesFor(withRoot(semantic("info", "color: red;")))).to.deep.equal([ "unexpected-in-group" ]);
        });

        it("requires the properties to be defined", () => {
            expect(rulesFor(semantic("info"))).to.deep.equal([ "override-without-definition" ]);
        });
    });

    describe("syntax that css-tree cannot validate", () => {
        it("is not reported as invalid", () => {
            expect(rulesFor(`:root { ${documentedVar("--imprint-x", "rgb(from #ededed r g b / 0.2)", "color")} }`)).to.deep.equal([]);
            expect(rulesFor(doc("inline text", "@elements inline", "@element kbd styles keys") + " kbd { color: rgb(from #ededed r g b / 0.2); }")).to.deep.equal([]);
        });
    });

    describe("doc comments", () => {
        it("reports a doc comment that documents nothing", () => {
            expect(rulesFor("/** lost */ /** also lost */ :root { }")).to.deep.equal([ "orphan-doc-comment", "orphan-doc-comment" ]);
        });

        it("reports a doc comment with two group tags", () => {
            expect(rulesFor("@theme { " + doc("@typography canon", "@sizing rootPixels") + " }")).to.deep.equal([ "conflicting-group-tags" ]);
        });

        it("reports a tag that does not start its own line", () => {
            expect(rulesFor("@theme { /** @typography canon @purpose titles */ --text-canon: 2.5rem; }"))
                .to.include("tag-not-on-own-line");
        });

        it("ignores plain comments", () => {
            expect(rulesFor(`:root {
                /**
                 * a documented variable
                 *
                 * @type size
                 */
                /* a plain comment */
                --imprint-x: 1px;
            }`)).to.deep.equal([]);
        });
    });
});

describe("checkStylesheet(), for classes", () => {
    const checkClasses = (tags: string, selector: string) => {
        const root = parseStylesheet("@layer components {\n/**\n * describes the rule\n *\n * @elements test\n" + tags + " */\n" + selector + " { color: red; }\n}", "test.css");
        return checkStylesheet(root).map((problem) => problem.rule + " " + problem.message);
    };

    it("accepts a class with a description", () => {
        expect(checkClasses(" * @class table-grid adds borders\n", ".table-grid td")).to.deep.equal([]);
    });

    it("reports a class with no description, once", () => {
        expect(checkClasses("", ".table-grid td, .table-grid th")).to.deep.equal([ "undocumented-class .table-grid has no description; add a @class tag for it" ]);
    });

    it("reports an empty description, a repeated one, and one for a class that doesn't exist", () => {
        expect(checkClasses(" * @class a\n", ".a")).to.deep.equal([ "missing-description @class a needs a description" ]);
        expect(checkClasses(" * @class a one\n * @class a two\n", ".a")[0]).to.include("duplicate-class .a is already described");
        expect(checkClasses(" * @class b two\n * @element td three\n", "td")).to.deep.equal([ "unknown-class @class b is not used in any selector" ]);
    });

    it("doesn't ask for descriptions of the classes that Shiki adds", () => {
        expect(checkClasses("", "pre .line")).to.deep.equal([]);
    });

    it("reports a component's extra classes, such as one for each state", () => {
        const root = parseStylesheet("@layer components {\n/**\n * a link\n *\n * @component link\n */\n.imprint-link:hover, .imprint-link-hover { color: red; }\n}", "test.css");
        expect(checkStylesheet(root).map((problem) => problem.rule)).to.deep.equal([ "undocumented-class" ]);
    });
});

describe("checkStylesheet(), for elements", () => {
    const checkElements = (tags: string, selector: string) => {
        const root = parseStylesheet("@layer base {\n/**\n * describes the rule\n *\n * @elements test\n" + tags + " */\n" + selector + " { color: red; }\n}", "test.css");
        return checkStylesheet(root).map((problem) => problem.rule + " " + problem.message);
    };

    it("accepts an element with a description", () => {
        expect(checkElements(" * @element h1 Styles titles.\n", "h1")).to.deep.equal([]);
    });

    it("reports an element with no description, once", () => {
        expect(checkElements("", "h1, h1:first-child")).to.deep.equal([ "undocumented-element h1 has a style, but no description; add an @element tag for it" ]);
    });

    it("reports an empty description, a repeated one, and one for an element with no style", () => {
        expect(checkElements(" * @element h1\n", "h1")).to.deep.equal([ "missing-description @element h1 needs a description" ]);
        expect(checkElements(" * @element h1 One.\n * @element h1 Two.\n", "h1")[0]).to.include("duplicate-element h1 is already described");
        expect(checkElements(" * @element h1 One.\n * @element h2 Two.\n", "h1")).to.deep.equal([ "unknown-element @element h2 has no style of its own" ]);
    });
});
