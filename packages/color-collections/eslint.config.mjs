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
