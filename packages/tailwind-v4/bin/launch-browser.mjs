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

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium, firefox, webkit } from "playwright";

const BROWSER_TYPES = { chromium, firefox, webkit };

export const BROWSER_NAMES = Object.keys(BROWSER_TYPES);

const deleteHome = (home) => {
    try {
        // macOS adds a Downloads folder, with an access rule that stops it being deleted; -N removes the rule
        execFileSync("chmod", [ "-RN", home ]);
        fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 });
    }
    catch (error) {
        console.warn("could not delete " + home + ": " + error.message);
    }
};

/**
 * launches one of Playwright's browsers
 *
 * On some Macs, Firefox exits with "Could not find profile folder" when it uses the real home folder. macOS programs look
 * up the home folder with CFFIXED_USER_HOME, so Firefox gets an empty temporary one, which is deleted when this process exits.
 */
export const launchBrowser = async (browserName) => {
    if (browserName !== "firefox" || process.platform !== "darwin") {
        return BROWSER_TYPES[browserName].launch();
    }

    const home = fs.mkdtempSync(path.join(os.tmpdir(), "imprint-firefox-home-"));
    process.on("exit", () => deleteHome(home));
    fs.mkdirSync(path.join(home, "Library", "Application Support"), { recursive: true });
    fs.mkdirSync(path.join(home, "Library", "Caches"), { recursive: true });

    return firefox.launch({ env: { ...process.env, CFFIXED_USER_HOME: home } });
};
