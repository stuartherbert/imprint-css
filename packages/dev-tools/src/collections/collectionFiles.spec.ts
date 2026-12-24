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
import { afterEach, beforeEach, describe, it } from "mocha";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findStaleFiles, writeCollection } from "./collectionFiles.ts";

describe("collection files", () => {
    let tempDir: string;
    let collectionDir: string;

    beforeEach(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "imprint-collections-"));
        collectionDir = path.join(tempDir, "CssVars");
    });

    afterEach(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    const entries = new Map([ [ "a", { name: "--a" } ], [ "b", { name: "--b" } ] ]);

    it("writes one JSON file for each entry", () => {
        writeCollection(collectionDir, entries);

        expect(fs.readdirSync(collectionDir).sort()).to.deep.equal([ "a.json", "b.json" ]);
        expect(fs.readFileSync(path.join(collectionDir, "a.json"), "utf8")).to.equal("{\n    \"name\": \"--a\"\n}\n");
    });

    it("deletes the files of entries that no longer exist, and leaves other kinds of file alone", () => {
        writeCollection(collectionDir, entries);
        fs.writeFileSync(path.join(collectionDir, "README.md"), "");

        writeCollection(collectionDir, new Map([ [ "a", { name: "--a" } ] ]));

        expect(fs.readdirSync(collectionDir).sort()).to.deep.equal([ "README.md", "a.json" ]);
    });

    it("finds nothing stale straight after writing", () => {
        writeCollection(collectionDir, entries);

        expect(findStaleFiles(collectionDir, entries)).to.deep.equal([]);
    });

    it("finds missing, changed and leftover files", () => {
        writeCollection(collectionDir, new Map([ [ "a", { name: "changed" } ], [ "old", {} ] ]));

        expect(findStaleFiles(collectionDir, entries)).to.deep.equal([ "a.json", "b.json", "old.json" ].map((file) => path.join(collectionDir, file)));
    });

    it("finds every file stale if the folder doesn't exist", () => {
        expect(findStaleFiles(collectionDir, entries)).to.have.length(2);
    });
});
