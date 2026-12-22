import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "prettier";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demoRoot = join(root, "demo");

function isWithin(directory, filePath) {
  const path = relative(directory, filePath);

  return (
    path !== "" &&
    path !== ".." &&
    !path.startsWith(`..${sep}`) &&
    !isAbsolute(path)
  );
}

export async function assembleHtml(template, rootDirectory = demoRoot) {
  const allowedRoots = [
    resolve(rootDirectory, "assets"),
    resolve(rootDirectory, "../lib/components"),
  ];
  const includePattern = /<!--\s*@include\s+([\w./-]+)\s*-->/g;

  async function expandFragments(html, includedPaths = []) {
    const includes = [...html.matchAll(includePattern)];

    for (const [placeholder, relativePath] of includes) {
      const fragmentPath = resolve(rootDirectory, relativePath);
      const isAllowed = allowedRoots.some((allowedRoot) =>
        isWithin(allowedRoot, fragmentPath),
      );

      if (!isAllowed) {
        throw new Error("Invalid HTML fragment path: " + relativePath);
      }

      if (includedPaths.includes(fragmentPath)) {
        throw new Error("Circular HTML fragment include: " + relativePath);
      }

      const fragment = await readFile(fragmentPath, "utf-8");
      const expandedFragment = await expandFragments(fragment, [
        ...includedPaths,
        fragmentPath,
      ]);
      html = html.replace(placeholder, expandedFragment.trimEnd());
    }

    return html;
  }

  const html = await expandFragments(template);

  if (/<!--\s*@include\b/.test(html)) {
    throw new Error("Unresolved HTML fragment include found.");
  }

  return format(html, { filepath: join(rootDirectory, "index.html") });
}
