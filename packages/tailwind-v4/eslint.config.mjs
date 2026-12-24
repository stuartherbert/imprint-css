import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import globals from "globals";

export default [
    {
        ignores: [
            "dist/**/*",
        ],
    },
    js.configs.recommended,
    ...typescriptEslint.configs["flat/recommended"],
    {
        files: [ "**/*.mjs", "**/*.ts" ],

        plugins: {
            "@stylistic": stylistic,
        },

        languageOptions: {
            globals: globals.node,
        },

        rules: {
            "@stylistic/indent": [ "error", 4, { SwitchCase: 1 } ],
            "@stylistic/linebreak-style": [ "error", "unix" ],
            "@stylistic/quotes": [ "error", "double" ],
            "@stylistic/semi": [ "error", "always" ],
            "@typescript-eslint/method-signature-style": [ "error", "property" ],
            "@typescript-eslint/no-explicit-any": "off",
            "@typescript-eslint/no-import-type-side-effects": "error",
        },
    },
    {
        files: [ "test/**/*.ts" ],

        languageOptions: {
            globals: globals.mocha,
        },

        rules: {
            // chai's assertions can end in a property, such as `.to.be.empty`
            "@typescript-eslint/no-unused-expressions": "off",
        },
    },
    {
        // some of this script's functions run inside the web page
        files: [ "bin/compare-docs-worker.mjs" ],

        languageOptions: {
            globals: globals.browser,
        },
    },
];
