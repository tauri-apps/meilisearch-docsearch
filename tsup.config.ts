import { defineConfig, Options } from "tsup";
import { transform } from "@solidjs/compiler";
import type { Plugin } from "esbuild";
// @ts-expect-error node built-in module
import { readFileSync } from "node:fs";
// @ts-expect-error node built-in module
import { dirname } from "node:path";

const VERSION = JSON.parse(readFileSync("package.json", "utf-8")).version;

const solidPlugin: Plugin = {
  name: "solid",
  setup(build) {
    build.onLoad({ filter: /\.tsx$/ }, ({ path }) => {
      const { code } = transform(readFileSync(path, "utf-8"), {
        filename: path,
      });
      return {
        contents: code,
        loader: "ts",
        resolveDir: dirname(path),
        watchFiles: [path],
      };
    });
  },
};

export default defineConfig(
  (config) =>
    [
      // ESM and CJS builds published to NPM
      {
        entry: ["src/index.tsx"],
        format: ["esm", "cjs"],
        dts: true,
        platform: "browser",
        noExternal: ["solid-js", "@solidjs/web"],
        clean: !config.watch,
        minify: false,
        esbuildPlugins: [solidPlugin],
        env: {
          VERSION,
        },
      },

      // Solid-JS builds published to NPM
      {
        entry: ["src/index.solid.tsx"],
        format: "esm",
        dts: true,
        clean: !config.watch,
        minify: false,
        esbuildOptions: (options) => {
          options.jsx = "preserve";
        },
        outExtension: () => ({
          js: ".jsx",
        }),
        env: {
          VERSION,
        },
      },

      // Global window object bundled
      {
        entry: ["src/index.tsx"],
        format: ["iife"],
        noExternal: [/(.*)/],
        clean: !config.watch,
        minify: true,
        esbuildPlugins: [solidPlugin],
        env: {
          VERSION,
        },
        globalName: "__docsearch_meilisearch__",
        platform: "browser",
        footer: {
          js: "if (!'__docsearch_meilisearch__' in window) window.__docsearch_meilisearch__ = __docsearch_meilisearch__",
        },
      },

      // ESM bundled
      {
        entry: ["src/index.tsx"],
        format: ["esm"],
        clean: !config.watch,
        minify: true,
        esbuildPlugins: [solidPlugin],
        noExternal: [/(.*)/],
        outExtension: () => ({
          js: ".bundled.esm.js",
        }),
        env: {
          VERSION,
        },
        platform: "browser",
      },

      // CSS
      {
        entry: [
          "src/styles/index.css",
          "src/styles/variables.css",
          "src/styles/button.css",
          "src/styles/modal.css",
        ],
        clean: !config.watch,
        minify: false,
      },
    ] as Options[],
);
