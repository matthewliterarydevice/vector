"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");

const ROOT = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));
const jsOnly = args.has("--js-only");
const cssOnly = args.has("--css-only");

const JS_ENTRYPOINTS = [
  ["public/app.js", "public/app.bundle.js"],
  ["public/profile.js", "public/profile.bundle.js"],
  ["public/leaderboard.js", "public/leaderboard.bundle.js"],
  ["public/shop.js", "public/shop.bundle.js"],
  ["public/settings.js", "public/settings.bundle.js"],
  ["public/replay.js", "public/replay.bundle.js"],
];

function collectJsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  const tasks = [];

  if (!cssOnly) {
    for (const [entry, outfile] of JS_ENTRYPOINTS) {
      tasks.push(
        esbuild.build({
          entryPoints: [path.join(ROOT, entry)],
          bundle: true,
          platform: "browser",
          target: "es2020",
          outfile: path.join(ROOT, outfile),
        }),
      );
    }
  }

  const cssEntry = path.join(ROOT, "public/styles/main.css");
  if (!jsOnly && fs.existsSync(cssEntry)) {
    tasks.push(
      esbuild.build({
        entryPoints: [cssEntry],
        bundle: true,
        outfile: path.join(ROOT, "public/style.css"),
      }),
    );
  }

  await Promise.all(tasks);

  if (!cssOnly) {
    const serverFiles = [
      path.join(ROOT, "server.js"),
      ...collectJsFiles(path.join(ROOT, "server")),
    ];
    for (const file of serverFiles) {
      execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
    }
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
