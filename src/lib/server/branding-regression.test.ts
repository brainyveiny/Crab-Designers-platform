import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Product Branding Regression Checks — Crab Designer Platform", () => {
  const disallowedTerms = [
    "Crab Headquarters",
    "Crab HQ",
    "Crab-HQ",
  ];

  const appDir = path.resolve(process.cwd(), "src/app");
  const componentsDir = path.resolve(process.cwd(), "src/components");

  function getFilesRecursively(dir: string, fileList: string[] = []): string[] {
    if (!fs.existsSync(dir)) return fileList;
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        getFilesRecursively(fullPath, fileList);
      } else if (file.endsWith(".tsx") || (file.endsWith(".ts") && !file.endsWith(".test.ts"))) {
        fileList.push(fullPath);
      }
    }
    return fileList;
  }

  const userFacingFiles = [
    ...getFilesRecursively(appDir),
    ...getFilesRecursively(componentsDir),
  ];

  it("ensures no user-facing UI files contain obsolete 'Crab HQ' or 'Crab Headquarters' branding", () => {
    const violations: { file: string; line: number; term: string; snippet: string }[] = [];

    for (const filePath of userFacingFiles) {
      const content = fs.readFileSync(filePath, "utf-8");
      const lines = content.split("\n");

      lines.forEach((line, index) => {
        for (const term of disallowedTerms) {
          if (line.includes(term)) {
            violations.push({
              file: path.relative(process.cwd(), filePath),
              line: index + 1,
              term,
              snippet: line.trim(),
            });
          }
        }
      });
    }

    expect(
      violations,
      `Found obsolete branding references in user-facing files:\n${violations
        .map((v) => `  - ${v.file}:${v.line} [${v.term}] "${v.snippet}"`)
        .join("\n")}`
    ).toEqual([]);
  });
});
