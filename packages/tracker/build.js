#!/usr/bin/env node
/**
 * HeatKit Tracker — esbuild bundler
 * Produces:
 *   dist/tracker.iife.js  — for <script> tag embed (< 5KB gzipped target)
 *   dist/tracker.esm.js   — ES module for npm
 *   dist/tracker.cjs.js   — CommonJS for npm (Node compat)
 */
const esbuild = require("esbuild")
const path = require("path")
const fs = require("fs")
const zlib = require("zlib")

const isWatch = process.argv.includes("--watch")

const entry = path.resolve(__dirname, "src/tracker.ts")
const outDir = path.resolve(__dirname, "dist")

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })

const sharedOptions = {
  entryPoints: [entry],
  bundle: true,
  sourcemap: false,
  target: ["es2017", "chrome70", "firefox65", "safari12"],
  tsconfig: path.resolve(__dirname, "tsconfig.json"),
  logLevel: "info",
}

async function build() {
  // IIFE build for <script> tag embed
  await esbuild.build({
    ...sharedOptions,
    outfile: path.join(outDir, "tracker.iife.js"),
    format: "iife",
    globalName: "HeatKitBundle",
    minify: true,
  })

  // ESM build for npm
  await esbuild.build({
    ...sharedOptions,
    outfile: path.join(outDir, "tracker.esm.js"),
    format: "esm",
    minify: false,
  })

  // CJS build for npm
  await esbuild.build({
    ...sharedOptions,
    outfile: path.join(outDir, "tracker.cjs.js"),
    format: "cjs",
    minify: false,
  })

  // Report gzipped size of IIFE
  const iifeContent = fs.readFileSync(path.join(outDir, "tracker.iife.js"))
  const gzipped = zlib.gzipSync(iifeContent)
  const kb = (gzipped.length / 1024).toFixed(2)
  console.log(`\n✅ tracker.iife.js gzipped: ${kb} KB (target: < 5 KB)`)

  if (parseFloat(kb) >= 5) {
    console.warn(`⚠️  Bundle exceeds 5 KB gzipped! Consider removing debug code.`)
  }
}

if (isWatch) {
  esbuild.context({
    ...sharedOptions,
    outfile: path.join(outDir, "tracker.iife.js"),
    format: "iife",
    minify: true,
  }).then(ctx => ctx.watch()).catch(() => process.exit(1))
} else {
  build().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
