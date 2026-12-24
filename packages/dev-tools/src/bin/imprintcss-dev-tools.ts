#!/usr/bin/env node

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

import fs from "node:fs";
import path from "node:path";
import type { Root } from "postcss";
import { checkStylesheet } from "../check/checkStylesheet.ts";
import { buildCssClassEntries, findUtilityNames } from "../collections/buildCssClassEntries.ts";
import { buildCssElementEntries } from "../collections/buildCssElementEntries.ts";
import { buildCssVarEntries } from "../collections/buildCssVarEntries.ts";
import { buildDeviceEntries } from "../collections/buildDeviceEntries.ts";
import { buildSizingUnitSets } from "../collections/buildSizingUnitSets.ts";
import { buildTypeSizeEntries } from "../collections/buildTypeSizeEntries.ts";
import { findStaleFiles, writeCollection } from "../collections/collectionFiles.ts";
import { findDocsPages } from "../collections/findDocsPages.ts";
import { linkCollections } from "../collections/linkCollections.ts";
import { generateRpxCss } from "../rpx/generateRpxCss.ts";
import { loadStylesheet } from "../stylesheet/loadStylesheet.ts";
import { compileClasses } from "../tailwind/compileClasses.ts";

const USAGE = `usage: imprintcss-dev-tools <command> [args]

commands:
  check <entry.css>                          lint the doc comments in a stylesheet
  write-collections <entry.css> <content>    write the docs site's data collections, in its src/content folder
  check-collections <entry.css> <content>    fail if the docs site's data collections are out of date
  generate-rpx <rpx.css>                     write the rpx @theme file
  check-rpx <rpx.css>                        fail if the rpx @theme file is out of date`;

const COMMANDS: Record<string, (args: string[]) => number | Promise<number>> = {
    "check": ([ entry ]) => {
        const problems = checkStylesheet(loadStylesheet(entry));
        problems.forEach((problem) => console.error(problem.location + "  " + problem.rule + "  " + problem.message));
        if (problems.length > 0) {
            console.error("\n" + problems.length + " problem(s) found");
            return 1;
        }
        console.log("no problems found");
        return 0;
    },

    "write-collections": async ([ entry, contentDir ]) => {
        const collections = await loadCollections(entry, contentDir);
        collections.forEach((entries, name) => {
            writeCollection(path.join(contentDir, name), entries);
            console.log("wrote " + entries.size + " entries to " + path.join(contentDir, name));
        });
        return 0;
    },

    "check-collections": async ([ entry, contentDir ]) => {
        const collections = await loadCollections(entry, contentDir);
        const staleFiles = [ ...collections ].flatMap(([ name, entries ]) => findStaleFiles(path.join(contentDir, name), entries));
        if (staleFiles.length > 0) {
            staleFiles.forEach((file) => console.error(file));
            console.error("\n" + staleFiles.length + " file(s) out of date; run `imprintcss-dev-tools write-collections " + entry + " " + contentDir + "`");
            return 1;
        }
        console.log("the collections in " + contentDir + " are up to date");
        return 0;
    },

    "generate-rpx": ([ output ]) => {
        fs.mkdirSync(path.dirname(output), { recursive: true });
        fs.writeFileSync(output, generateRpxCss());
        console.log("wrote " + output);
        return 0;
    },

    "check-rpx": ([ file ]) => {
        const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
        if (current !== generateRpxCss()) {
            console.error(file + " is out of date; run `imprintcss-dev-tools generate-rpx " + file + "`");
            return 1;
        }
        console.log(file + " is up to date");
        return 0;
    },
};

/**
 * loads a stylesheet, and stops with an error if `check` would fail
 */
function loadCheckedStylesheet(entry: string): Root {
    // shorthand
    const root = loadStylesheet(entry);
    const problems = checkStylesheet(root);

    // correctness
    if (problems.length > 0) {
        console.error("cannot build the collections: `imprintcss-dev-tools check " + entry + "` reports " + problems.length + " problem(s)");
        process.exit(1);
    }

    // all done
    return root;
}

/**
 * builds the entries for each data collection, keyed by the collection's name
 */
async function loadCollections(entry: string, contentDir: string): Promise<Map<string, ReadonlyMap<string, object>>> {
    // shorthand
    const root = loadCheckedStylesheet(entry);
    const docsPages = findDocsPages(contentDir);
    const compiledClasses = await compileClasses(root, findUtilityNames(root));

    // build each collection, and link them together
    const collections = {
        cssClasses: buildCssClassEntries(root, compiledClasses, docsPages),
        cssElements: buildCssElementEntries(root, compiledClasses, docsPages),
        cssVars: buildCssVarEntries(root, docsPages),
        devices: buildDeviceEntries(root, docsPages),
        typeSizes: buildTypeSizeEntries(root, docsPages),
    };
    linkCollections(collections);

    // all done
    return new Map<string, ReadonlyMap<string, object>>([
        [ "CssClasses", collections.cssClasses ],
        [ "CssElements", collections.cssElements ],
        [ "CssVars", collections.cssVars ],
        [ "Devices", collections.devices ],
        [ "TypeSizes", collections.typeSizes ],
        [ "sizingUnitSets", buildSizingUnitSets(root) ],
    ]);
}

const REQUIRED_ARGS: Record<string, number> = {
    "check": 1,
    "write-collections": 2,
    "check-collections": 2,
    "generate-rpx": 1,
    "check-rpx": 1,
};

const [ command, ...args ] = process.argv.slice(2);
const run = COMMANDS[command];

if (run === undefined || args.length < REQUIRED_ARGS[command]) {
    console.error(USAGE);
    process.exit(2);
}

process.exit(await run(args));
