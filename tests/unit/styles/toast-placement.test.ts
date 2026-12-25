import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const globalsCss = readFileSync(
  path.resolve(process.cwd(), "app/globals.css"),
  "utf8",
);

describe("toast placement", () => {
  it("anchors the toast viewport to the bottom left corner", () => {
    expect(globalsCss).toMatch(
      /body\s+\.app-toast-viewport\s*\{[^}]*left:\s*24px[^}]*\}/,
    );
    expect(globalsCss).toMatch(
      /body\s+\.app-toast-viewport\s*\{[^}]*right:\s*auto[^}]*\}/,
    );
  });

  it("keeps the offset on small screens", () => {
    expect(globalsCss).toMatch(
      /@media\s*\(max-width:\s*580px\)[\s\S]*?body\s+\.app-toast-viewport\s*\{[^}]*left:\s*12px[^}]*\}/,
    );
  });
});
