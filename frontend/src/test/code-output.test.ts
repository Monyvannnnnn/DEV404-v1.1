import { describe, expect, it } from "vitest";
import { buildProjectFiles, buildStandaloneHtml } from "@/lib/code-output";

describe("buildStandaloneHtml", () => {
  it("builds a single html document from separate html css and js parts", () => {
    const document = buildStandaloneHtml({
      html: "<main><h1>Hello</h1></main>",
      tailwind: "body { color: red; }",
      javascript: "console.log('ready');",
      python: "",
    });

    expect(document).toContain("body { color: red; }");
    expect(document).toContain("console.log('ready');");
    expect(document).toContain("<main><h1>Hello</h1></main>");
  });

  it("injects styles and scripts into a full html document", () => {
    const document = buildStandaloneHtml({
      html: "<!DOCTYPE html><html><head><title>Test</title></head><body><div>App</div></body></html>",
      tailwind: ".app { display: grid; }",
      javascript: "window.appLoaded = true;",
      python: "",
    });

    expect(document).toContain("<title>Test</title>");
    expect(document).toContain(".app { display: grid; }");
    expect(document).toContain("<div>App</div>");
    expect(document).toContain("window.appLoaded = true;");
  });
});

describe("buildProjectFiles", () => {
  it("creates a multi-file bundle for split html css js and python output", () => {
    const files = buildProjectFiles({
      html: "<main>Hello</main>",
      tailwind: "body { color: red; }",
      javascript: "console.log('ready');",
      python: "print('hello')",
    });

    expect(files.map((file) => file.name)).toEqual(["index.html", "styles.css", "script.js", "main.py"]);
    expect(files[0].content).toContain('<link rel="stylesheet" href="./styles.css">');
    expect(files[0].content).toContain('<script src="./script.js"></script>');
  });

  it("injects external asset links into a full html document", () => {
    const files = buildProjectFiles({
      html: "<html><head><title>Test</title></head><body><div>App</div></body></html>",
      tailwind: ".app { display: grid; }",
      javascript: "window.appLoaded = true;",
      python: "",
    });

    expect(files[0].content).toContain("<title>Test</title>");
    expect(files[0].content).toContain('<link rel="stylesheet" href="./styles.css"></head>');
    expect(files[0].content).toContain("<div>App</div>");
    expect(files[0].content).toContain('<script src="./script.js"></script>');
  });
});
