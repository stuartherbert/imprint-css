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

import type { AtRule, Declaration, Node, Root, Rule } from "postcss";
import { collectClassDocs } from "../docs/collectClassDocs.ts";
import { collectElementDocs } from "../docs/collectElementDocs.ts";
import { collectDocs, type DocEntry, type DocKind, type DocModel } from "../docs/collectDocs.ts";
import { findTag, findTags } from "../docs/parseDocComment.ts";
import { findClassNames } from "../stylesheet/findClassNames.ts";
import { findStyledElement } from "../stylesheet/findStyledElement.ts";
import { getAncestors } from "../stylesheet/getAncestors.ts";
import { getSourceLocation } from "../stylesheet/getSourceLocation.ts";
import { getRpxKey, getTypographyProperties, parseCustomVariant } from "../tailwind/themeNamespaces.ts";
import {
    buildDefinitionLookup,
    collectCustomProperties,
    determineDefinitionContext,
    hasConditionalAncestor,
    type CustomProperties,
} from "../vars/collectCustomProperties.ts";
import { isValidPropertyValue, matchesVarType } from "../vars/matchesVarType.ts";
import { findAllVarReferences, resolveVarReferences } from "../vars/resolveVarReferences.ts";
import { isVarType, VAR_TYPES } from "../vars/VarType.type.ts";
import type { Problem } from "./Problem.type.ts";

export interface CheckOptions {
    /** custom properties defined outside the stylesheet, e.g. by Tailwind itself */
    externalVarPatterns?: RegExp[];

    /** classes that something else adds to the page, e.g. a syntax highlighter */
    externalClassPatterns?: RegExp[];
}

const DEFAULT_EXTERNAL_VAR_PATTERNS = [ /^--tw-/ ];

/** Shiki puts each line of code in a `line` element */
const DEFAULT_EXTERNAL_CLASS_PATTERNS = [ /^line$/ ];

interface CheckContext {
    docs: DocModel;
    properties: CustomProperties;
    report: (rule: string, message: string, node: Node) => void;
}

export function checkStylesheet(root: Root, options: CheckOptions = {}): Problem[] {
    const docs = collectDocs(root);
    const properties = collectCustomProperties(root);
    const externalVarPatterns = options.externalVarPatterns ?? DEFAULT_EXTERNAL_VAR_PATTERNS;
    const isExternal = (name: string) => externalVarPatterns.some((pattern) => pattern.test(name));

    const problems: Problem[] = [ ...docs.problems ];
    const context: CheckContext = {
        docs,
        properties,
        report: (rule, message, node) => problems.push({ rule, message, location: getSourceLocation(node) }),
    };

    checkDuplicates(context);
    checkEverythingIsDocumented(root, context);
    checkClasses(root, options.externalClassPatterns ?? DEFAULT_EXTERNAL_CLASS_PATTERNS, context);
    checkElements(root, context);
    docs.entries.forEach((entry) => ENTRY_CHECKS[entry.kind](entry, context));
    checkReferences(root, isExternal, context);
    checkOverrides(isExternal, context);
    checkPropertyValues(root, context);
    checkSemanticFallbacks(context);

    return problems.sort((a, b) => a.location.localeCompare(b.location, undefined, { numeric: true }));
}

function checkDuplicates({ properties, report }: CheckContext) {
    properties.definitions.forEach((decls, name) => {
        decls.slice(1).forEach((decl) => report(
            "duplicate-custom-property",
            name + " is already defined at " + getSourceLocation(decls[0]),
            decl,
        ));
    });

    const seen = new Map<string, Declaration>();
    properties.overrides.forEach((decl) => {
        const key = buildContextKey(decl) + " " + decl.prop;
        const first = seen.get(key);
        if (first !== undefined) {
            report("duplicate-custom-property", decl.prop + " is already set in this context at " + getSourceLocation(first), decl);
            return;
        }
        seen.set(key, decl);
    });
}

function checkEverythingIsDocumented(root: Root, { docs, properties, report }: CheckContext) {
    properties.definitions.forEach((decls) => decls.forEach((decl) => {
        if (!docs.documentedBy.has(decl)) {
            report("undocumented-custom-property", decl.prop + " has no doc comment", decl);
        }
    }));

    root.walkRules((rule) => {
        if (rule.selector.trim() === ":root" || rule.parent?.type === "rule" || hasConditionalAncestor(rule)) {
            return;
        }
        if (!docs.documentedBy.has(rule)) {
            report("undocumented-rule", rule.selector + " is not covered by a @component or @elements doc comment", rule);
        }
    });

    root.walkAtRules(/^(utility|custom-variant)$/, (atRule) => {
        if (!docs.documentedBy.has(atRule)) {
            report("undocumented-" + atRule.name, "@" + atRule.name + " " + atRule.params + " has no doc comment", atRule);
        }
    });
}

const ENTRY_CHECKS: Record<DocKind, (entry: DocEntry, context: CheckContext) => void> = {
    var: checkVarEntry,
    utility: (entry, { report }) => requireDescription(entry, report),
    variant: checkVariantEntry,
    typography: checkTypographyEntry,
    sizing: checkSizingEntry,
    colors: (entry, context) => requireDeclarations(entry, context),
    component: checkComponentEntry,
    classes: () => undefined,
    elements: (entry, context) => {
        requireDescription(entry, context.report);
        requireRules(entry, context);
    },
    semantic: checkSemanticEntry,
    "semantic-fallbacks": (entry, context) => {
        requireDescription(entry, context.report);
        requireRules(entry, context).forEach((rule) => requireOnlyCustomProperties(entry, rule, context));
    },
};

function checkVarEntry(entry: DocEntry, { properties, report }: CheckContext) {
    const decl = entry.nodes[0] as Declaration;
    requireDescription(entry, report);

    if (determineDefinitionContext(decl) === "override") {
        report("documented-override", entry.name + " is documented where it is overridden; document it where it is defined", entry.doc.node);
    }

    const typeTag = findTag(entry.doc, "type");
    if (typeTag === undefined) {
        report("missing-type", entry.name + " needs a @type tag", entry.doc.node);
        return;
    }
    if (!isVarType(typeTag.text)) {
        report("unknown-type", entry.name + " has @type \"" + typeTag.text + "\"; expected one of: " + VAR_TYPES.join(", "), entry.doc.node);
        return;
    }

    const resolved = resolveVarReferences(decl.value, buildDefinitionLookup(properties));
    if (resolved.unresolved.length === 0 && matchesVarType(typeTag.text, resolved.value) === false) {
        const resolvedNote = resolved.value === decl.value ? "" : " (resolves to \"" + resolved.value + "\")";
        report(
            "type-mismatch",
            entry.name + " is @type " + typeTag.text + ", but \"" + decl.value + "\"" + resolvedNote + " is not a valid " + typeTag.text,
            decl,
        );
    }
}

function checkVariantEntry(entry: DocEntry, { report }: CheckContext) {
    const atRule = entry.nodes[0] as AtRule;
    if (findTag(entry.doc, "targets") === undefined) {
        report("missing-targets", "@custom-variant " + entry.name + " needs a @targets tag describing the devices it targets", entry.doc.node);
    }
    if (parseCustomVariant(atRule.params) === undefined) {
        report("unsupported-variant", "@custom-variant " + entry.name + " must use the form: @custom-variant name (@media ...);", atRule);
    }
}

function checkTypographyEntry(entry: DocEntry, context: CheckContext) {
    if (findTag(entry.doc, "purpose") === undefined) {
        context.report("missing-purpose", "@typography " + entry.name + " needs a @purpose tag", entry.doc.node);
    }

    const allowed = getTypographyProperties(entry.name);
    requireDeclarations(entry, context).forEach((decl) => {
        if (!Object.values(allowed).includes(decl.prop)) {
            context.report(
                "unexpected-in-group",
                "@typography " + entry.name + " can only contain " + Object.values(allowed).join(", ") + "; found " + decl.prop,
                decl,
            );
        }
    });

    if (!entry.nodes.some((node) => node.type === "decl" && node.prop === allowed.fontSize)) {
        context.report("missing-font-size", "@typography " + entry.name + " must define " + allowed.fontSize, entry.doc.node);
    }
}

function checkSizingEntry(entry: DocEntry, context: CheckContext) {
    const values = new Map<string, Declaration>();

    requireDeclarations(entry, context).forEach((decl) => {
        const key = getRpxKey(decl.prop);
        if (key === undefined) {
            context.report("unexpected-in-group", "@sizing " + entry.name + " cannot contain " + decl.prop, decl);
            return;
        }

        const first = values.get(key);
        if (first !== undefined && first.value !== decl.value) {
            context.report(
                "inconsistent-sizing",
                decl.prop + " is " + decl.value + ", but " + first.prop + " is " + first.value,
                decl,
            );
        }
        values.set(key, first ?? decl);
    });
}

function checkComponentEntry(entry: DocEntry, context: CheckContext) {
    requireDescription(entry, context.report);

    const componentClass = ".imprint-" + entry.name;
    const documentedModifiers = new Set(findTags(entry.doc, "modifier").map((tag) => tag.text.split(/\s+/)[0]));
    const usedModifiers = new Set<string>();

    requireRules(entry, context).forEach((rule) => {
        rule.selectors
            .filter((selector) => !selector.includes(componentClass))
            .forEach((selector) => context.report(
                "component-selector",
                "@component " + entry.name + " covers \"" + selector + "\", which does not target " + componentClass,
                rule,
            ));

        const rulesToScan: Rule[] = [ rule ];
        rule.walkRules((nested) => { rulesToScan.push(nested); });
        rulesToScan.forEach((scanned) => {
            for (const [ , modifier ] of scanned.selector.matchAll(/\.(--[\w-]+)/g)) {
                usedModifiers.add(modifier);
                if (!documentedModifiers.has(modifier)) {
                    context.report("undocumented-modifier", "@component " + entry.name + " uses modifier " + modifier + ", which has no @modifier tag", scanned);
                }
            }
        });
    });

    documentedModifiers.forEach((modifier) => {
        if (!usedModifiers.has(modifier)) {
            context.report("unused-modifier", "@component " + entry.name + " documents modifier " + modifier + ", which none of its rules use", entry.doc.node);
        }
    });
}

function checkSemanticEntry(entry: DocEntry, context: CheckContext) {
    requireDescription(entry, context.report);

    const className = buildSemanticSelector(entry.name);
    requireRules(entry, context).forEach((rule) => {
        if (!rule.selectors.includes(className)) {
            context.report("semantic-selector", "@semantic " + entry.name + " covers \"" + rule.selector + "\", which does not target " + className, rule);
        }
        requireOnlyCustomProperties(entry, rule, context);
    });
}

/**
 * every class must be described once, and every description must be for a class that a selector uses
 */
function checkClasses(root: Root, externalPatterns: RegExp[], { docs, report }: CheckContext) {
    const described = new Map<string, DocEntry>();
    const used = new Set<string>();

    // check the descriptions
    for (const classDoc of collectClassDocs(docs)) {
        const { name, description, modifiers, entry } = classDoc;

        if (described.has(name)) {
            report("duplicate-class", "." + name + " is already described at " + getSourceLocation(described.get(name)!.doc.node), entry.doc.node);
        }
        if (classDoc.kind === "style" && description.length === 0) {
            report("missing-description", "@class " + name + " needs a description", entry.doc.node);
        }

        described.set(name, entry);
        modifiers.forEach((modifier) => described.set(modifier.name, entry));
    }

    // check the classes in every selector
    root.walkRules((rule) => {
        for (const name of findClassNames(rule.selector)) {
            const isExternal = externalPatterns.some((pattern) => pattern.test(name));
            const isKnown = used.has(name) || described.has(name) || isExternal;
            used.add(name);

            if (!isKnown && !hasOwnClassCheck(name, rule, docs)) {
                report("undocumented-class", "." + name + " has no description; add a @class tag for it", rule);
            }
        }
    });

    // check that each `@class` tag is for a real class
    docs.entries.forEach((entry) => findTags(entry.doc, "class").forEach((tag) => {
        const name = tag.text.split(/\s+/)[0];
        if (!used.has(name)) {
            report("unknown-class", "@class " + name + " is not used in any selector", entry.doc.node);
        }
    }));
}

/**
 * every HTML element that has a style must be described once
 */
function checkElements(root: Root, { docs, report }: CheckContext) {
    const described = new Map<string, DocEntry>();
    const styled = new Set<string>();

    // check the descriptions
    const elementDocs = collectElementDocs(docs);
    for (const { name, description, entry } of elementDocs) {
        if (described.has(name)) {
            report("duplicate-element", name + " is already described at " + getSourceLocation(described.get(name)!.doc.node), entry.doc.node);
        }
        if (description.length === 0) {
            report("missing-description", "@element " + name + " needs a description", entry.doc.node);
        }
        described.set(name, entry);
    }

    // check the element that each selector styles
    root.walkRules((rule) => {
        // nested rules belong to the outer rule's element, and a rule with no doc comment is already reported
        if (rule.parent?.type === "rule" || !docs.documentedBy.has(rule)) {
            return;
        }

        for (const selector of rule.selectors) {
            const name = findStyledElement(selector);
            if (name !== undefined && !styled.has(name) && !described.has(name)) {
                report("undocumented-element", name + " has a style, but no description; add an @element tag for it", rule);
            }
            if (name !== undefined) {
                styled.add(name);
            }
        }
    });

    // check that each description is for an element with a style
    for (const { name, entry } of elementDocs) {
        if (!styled.has(name)) {
            report("unknown-element", "@element " + name + " has no style of its own", entry.doc.node);
        }
    }
}

/**
 * some rules have checks of their own, which give a more helpful message
 */
function hasOwnClassCheck(name: string, rule: Rule, docs: DocModel): boolean {
    // shorthand
    const outermostRule = [ rule, ...getAncestors(rule) ].filter((node) => node.type === "rule").at(-1)!;
    const entry = docs.documentedBy.get(outermostRule);

    // special case: `checkEverythingIsDocumented()` reports a rule with no doc comment
    if (entry === undefined) {
        return !hasConditionalAncestor(rule);
    }

    // general case
    return entry.kind === "semantic"
        || entry.kind === "semantic-fallbacks"
        || (entry.kind === "component" && !name.startsWith("imprint-" + entry.name));
}

/**
 * every semantic class needs the fallbacks, apart from one defined
 * alongside `:root`, which already sets every property itself
 */
function checkSemanticFallbacks({ docs, report }: CheckContext) {
    const semanticClasses = docs.entries.filter((entry) => entry.kind === "semantic");
    const fallbacks = docs.entries.filter((entry) => entry.kind === "semantic-fallbacks");

    fallbacks.slice(1).forEach((entry) => report(
        "duplicate-semantic-fallbacks",
        "there is already a @semantic-fallbacks doc comment at " + getSourceLocation(fallbacks[0].doc.node),
        entry.doc.node,
    ));
    if (fallbacks.length === 0) {
        return;
    }

    const listed = new Set<string>();
    fallbacks.flatMap((entry) => entry.nodes)
        .filter((node): node is Rule => node.type === "rule")
        .forEach((rule) => {
            for (const [ , name ] of rule.selector.matchAll(/\.--imprint-([\w-]+)/g)) {
                listed.add(name);
            }
        });

    semanticClasses.forEach((semantic) => {
        const definedWithRoot = semantic.nodes.some((node) => node.type === "rule" && node.selectors.includes(":root"));
        if (definedWithRoot && listed.has(semantic.name)) {
            report("unneeded-semantic-fallbacks", "@semantic " + semantic.name + " is defined with :root, so it must not be listed in the @semantic-fallbacks rule", fallbacks[0].doc.node);
        }
        if (!definedWithRoot && !listed.has(semantic.name)) {
            report("missing-semantic-fallbacks", "@semantic " + semantic.name + " is not listed in the @semantic-fallbacks rule", semantic.doc.node);
        }
    });

    listed.forEach((name) => {
        if (!semanticClasses.some((semantic) => semantic.name === name)) {
            report("unknown-semantic", "the @semantic-fallbacks rule lists " + buildSemanticSelector(name) + ", which has no @semantic doc comment", fallbacks[0].doc.node);
        }
    });
}

function requireOnlyCustomProperties(entry: DocEntry, rule: Rule, { report }: CheckContext) {
    rule.each((node) => {
        if (node.type === "decl" && !node.prop.startsWith("--")) {
            report("unexpected-in-group", describeEntry(entry) + " can only set custom properties; found " + node.prop, node);
        }
    });
}

export function buildSemanticSelector(name: string): string {
    return ".--imprint-" + name;
}

function checkReferences(root: Root, isExternal: (name: string) => boolean, { properties, report }: CheckContext) {
    root.walkDecls((decl) => {
        findAllVarReferences(decl.value)
            .filter((reference) => reference.fallback === undefined)
            .filter((reference) => !properties.definitions.has(reference.name) && !isExternal(reference.name))
            .forEach((reference) => report(
                "undefined-custom-property",
                decl.prop + " uses var(" + reference.name + "), which is never defined",
                decl,
            ));
    });
}

function checkOverrides(isExternal: (name: string) => boolean, { properties, report }: CheckContext) {
    properties.overrides
        .filter((decl) => !properties.definitions.has(decl.prop) && !isExternal(decl.prop))
        .forEach((decl) => report(
            "override-without-definition",
            decl.prop + " is set here, but has no top-level definition in :root or @theme",
            decl,
        ));
}

function checkPropertyValues(root: Root, { properties, report }: CheckContext) {
    const lookup = buildDefinitionLookup(properties);

    root.walkDecls((decl) => {
        if (decl.prop.startsWith("--") || getAncestors(decl).some((parent) => parent.type === "atrule" && parent.name === "utility")) {
            return;
        }

        const resolved = resolveVarReferences(decl.value, lookup);
        if (resolved.unresolved.length > 0 || isValidPropertyValue(decl.prop, resolved.value) !== false) {
            return;
        }

        const resolvedNote = resolved.value === decl.value ? "" : " (resolves to \"" + resolved.value + "\")";
        report("invalid-value", "\"" + decl.value + "\"" + resolvedNote + " is not a valid value for " + decl.prop, decl);
    });
}

function requireDescription(entry: DocEntry, report: CheckContext["report"]) {
    if (entry.doc.description.length === 0) {
        report("missing-description", describeEntry(entry) + " needs a description", entry.doc.node);
    }
}

function requireDeclarations(entry: DocEntry, { report }: CheckContext): Declaration[] {
    return entry.nodes.filter((node): node is Declaration => {
        if (node.type === "decl") {
            return true;
        }
        report("unexpected-in-group", describeEntry(entry) + " can only document custom properties", node);
        return false;
    });
}

function requireRules(entry: DocEntry, { report }: CheckContext): Rule[] {
    return entry.nodes.filter((node): node is Rule => {
        if (node.type === "rule") {
            return true;
        }
        report("unexpected-in-group", describeEntry(entry) + " can only document style rules", node);
        return false;
    });
}

function describeEntry(entry: DocEntry): string {
    return entry.kind === "var" ? entry.name : "@" + entry.kind + " " + entry.name;
}

function buildContextKey(node: Node): string {
    return getAncestors(node)
        .reverse()
        .map((parent) => parent.type === "rule" ? parent.selector : "@" + parent.name + " " + parent.params)
        .join(" / ");
}
