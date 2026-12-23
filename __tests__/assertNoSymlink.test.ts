import fs from "fs";
import os from "os";
import path from "path";
import { assertNoSymlink } from "../.github/scripts/assert-no-symlink";
import { processOperation } from "../.github/scripts/sync-files";

const mapping = { "content/": "content/zh/" };
const originalCwd = process.cwd();
let root: string;

beforeEach(() => {
  root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "symlink-")));
  fs.mkdirSync(path.join(root, "content/zh/real"), { recursive: true });
  fs.mkdirSync(path.join(root, "outside"));
  fs.writeFileSync(path.join(root, "outside/a.mdx"), "secret");
  fs.writeFileSync(path.join(root, "content/zh/real/a.mdx"), "text");
  // "junction" lets Windows create the link without admin rights
  fs.symlinkSync(path.join(root, "outside"), path.join(root, "content/zh/linked"), "junction");
  process.chdir(root);
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(root, { recursive: true, force: true });
});

describe("assertNoSymlink", () => {
  it.each(["content/zh/real/a.mdx", "content/zh/new/folder/a.mdx"])("accepts %s", (file) => {
    expect(() => assertNoSymlink(file)).not.toThrow();
  });

  it.each(["content/zh/linked", "content/zh/linked/a.mdx", "content/zh/linked/new/a.mdx"])(
    "refuses %s",
    (file) => {
      expect(() => assertNoSymlink(file)).toThrow("Refusing to follow a symlink");
    },
  );
});

describe("processOperation", () => {
  it.each([
    { operation: "removed", filename: "content/linked/a.mdx" },
    { operation: "renamed", previous_filename: "content/linked/a.mdx", filename: "content/b.mdx" },
    { operation: "renamed", previous_filename: "content/real/a.mdx", filename: "content/linked/b.mdx" },
    { operation: "copied", previous_filename: "content/linked/a.mdx", filename: "content/b.mdx" },
    { operation: "copied", previous_filename: "content/real/a.mdx", filename: "content/linked/new/b.mdx" },
  ])("refuses to go through a symlinked folder: %j", (operation) => {
    expect(() => processOperation(operation, mapping)).toThrow("Refusing to follow a symlink");
    expect(fs.readdirSync("outside")).toEqual(["a.mdx"]);
    expect(fs.existsSync("content/zh/real/a.mdx")).toBe(true);
  });

  it("still renames and removes ordinary files", () => {
    processOperation(
      { operation: "renamed", previous_filename: "content/real/a.mdx", filename: "content/new/b.mdx" },
      mapping,
    );
    expect(fs.readFileSync("content/zh/new/b.mdx", "utf8")).toBe("text");
    processOperation({ operation: "removed", filename: "content/new/b.mdx" }, mapping);
    expect(fs.existsSync("content/zh/new/b.mdx")).toBe(false);
  });
});
