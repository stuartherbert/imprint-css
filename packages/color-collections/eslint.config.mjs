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

import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import globals from "globals";

export default [
    {
        ignores: [
            "eslint.config.mjs",
            "**/*.spec.ts",
            "**/_fixtures/**/*",
            ".mocharc.cjs",
            "coverage/",
            "lib/",
        ],
    },
    js.configs.recommended,
    ...typescriptEslint.configs["flat/recommended-type-checked"],
    {
        files: [ "src/**/*.ts" ],

        plugins: {
            "@stylistic": stylistic,
        },

        languageOptions: {
            globals: globals.node,
            parserOptions: {
                project: [ "./tsconfig-build.json" ],
                tsconfigRootDir: import.meta.dirname,
            },
        },

        rules: {
            "@stylistic/indent": [ "error", 4, { SwitchCase: 1 } ],
            "@stylistic/linebreak-style": [ "error", "unix" ],
            "@stylistic/quotes": [ "error", "double" ],
            "@stylistic/semi": [ "error", "always" ],
            "@typescript-eslint/method-signature-style": [ "error", "property" ],
            "@typescript-eslint/no-base-to-string": "off",
            "@typescript-eslint/no-explicit-any": "off",
            "@typescript-eslint/no-import-type-side-effects": "error",
            "@typescript-eslint/no-unused-vars": "off",
        },
    },
];
