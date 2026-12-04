import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { transformSync } from "esbuild";

function fingerprint(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
}

// Il sito resta servibile così com'è in sviluppo; solo la copia per Pages viene minificata.
function minify(file) {
  const loader = file.endsWith(".css") ? "css" : "js";
  writeFileSync(file, transformSync(readFileSync(file, "utf8"), { loader, minify: true }).code);
}

function canonicalPath(path) {
  if (existsSync(path)) return realpathSync(path);
  return join(canonicalPath(dirname(path)), basename(path));
}

function containsPath(parent, child) {
  const difference = relative(parent, child);
  return difference !== ".." && !difference.startsWith(`..${sep}`);
}

const articleOrganization = {
  "@type": "Organization",
  "@id": "https://cfready.it/#organization",
  name: "Temisfera",
  url: "https://cfready.it/",
};

function completeGuideArticle(html) {
  return html.replace(
    /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,
    (original, opening, json, closing) => {
      const data = JSON.parse(json);
      const article = data["@graph"]?.find((entry) => entry["@type"] === "Article");
      if (!article) return original;
      article.author = articleOrganization;
      article.publisher = articleOrganization;
      return opening + JSON.stringify(data) + closing;
    },
  );
}

export function preparePagesSite(sourceDirectory, outputDirectory) {
  const source = realpathSync(sourceDirectory);
  const output = resolve(outputDirectory);
  const destination = canonicalPath(output);
  if (containsPath(source, destination) || containsPath(destination, source)) {
    throw new Error("La directory Pages preparata deve essere separata dalla sorgente.");
  }

  rmSync(output, { force: true, recursive: true });
  cpSync(source, output, { recursive: true });

  const assets = new Map();
  for (const name of ["menu.js", "style.css", "tokens.css"]) {
    const extensionIndex = name.lastIndexOf(".");
    const versionedName = `${name.slice(0, extensionIndex)}.${fingerprint(join(source, name))}${name.slice(extensionIndex)}`;
    renameSync(join(output, name), join(output, versionedName));
    minify(join(output, versionedName));
    assets.set(name, versionedName);
  }

  for (const relativeFile of readdirSync(output, { recursive: true, encoding: "utf8" })) {
    if (!relativeFile.endsWith(".html")) continue;
    const htmlFile = join(output, relativeFile);
    let html = readFileSync(htmlFile, "utf8");
    if (/^(?:guide|en\/guides)\//.test(relativeFile)) {
      html = completeGuideArticle(html);
    }
    for (const [name, versionedName] of assets) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      html = html.replace(
        new RegExp(`((?:href|src)=["'](?:\\.{1,2}\\/|\\/)*)${escaped}(["'])`, "g"),
        `$1${versionedName}$2`,
      );
    }
    writeFileSync(htmlFile, html);
  }

  return Object.fromEntries(assets);
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectExecution) {
  const [sourceDirectory, outputDirectory] = process.argv.slice(2);
  if (!sourceDirectory || !outputDirectory) {
    throw new Error(`Uso: ${basename(process.argv[1])} <directory-sorgente> <directory-output>`);
  }
  preparePagesSite(sourceDirectory, outputDirectory);
}
