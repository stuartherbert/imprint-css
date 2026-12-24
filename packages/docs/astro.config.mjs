import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import { defineConfig } from 'astro/config';
import remarkSectionize from "remark-sectionize";

import tailwindcss from "@tailwindcss/vite";

import customTheme from "./phix-light.json";

// https://astro.build/config
export default defineConfig({
  // Astro's default ("jsx") removes the spaces between inline elements that are on separate lines
  compressHTML: true,
  build: {
    format: 'preserve',
  },
  markdown: {
    shikiConfig: {
      theme: customTheme,
      // Add custom languages
      // Note: Shiki has countless langs built-in, including .astro!
      // https://shiki.style/languages
      langs: [],
      // Enable word wrap to prevent horizontal scrolling
      wrap: true,
      // Add custom transformers: https://shiki.style/guide/transformers
      // Find common transformers: https://shiki.style/packages/transformers
      transformers: [],
    },
    // Astro's default Markdown processor does not support remark plugins
    processor: unified({
      gfm: true,
      remarkPlugins: [remarkSectionize],
    }),
  },
  integrations: [
    mdx(),
  ],
  server: {
    host: true,
  },
  vite: {
    plugins: [
      tailwindcss(),
    ],
    server: {
        allowedHosts: [
            ".local",
            "freya",
            "gna",
            "sunna",
            // "freya.tail556e87.ts.net",
        ]
    }
  }
});