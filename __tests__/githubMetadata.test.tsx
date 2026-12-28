/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import GitHubMetadata from "@utils/githubMetadata";

const DOC = "content/docs/YakShaver/install.mdx";
const commit = (name: string, date: string) => ({ commit: { author: { name, date } } });

function mockGitHub(byPerPage: Record<string, unknown[]>, ok = true) {
  global.fetch = jest.fn(async (url: string) => ({
    ok,
    status: ok ? 200 : 403,
    json: async () => byPerPage[new URL(url).searchParams.get("per_page") ?? ""],
  })) as unknown as typeof fetch;
}

describe("GitHubMetadata", () => {
  beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it("shows the latest author and links to the doc's history", async () => {
    mockGitHub({
      "1": [commit("Jane Doe", "2026-12-01T00:00:00Z")],
      "100": [commit("Jane Doe", "2026-12-01T00:00:00Z"), commit("Sam Roe", "2026-01-01T00:00:00Z")],
    });

    render(await GitHubMetadata({ path: DOC }));

    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "See history" });
    expect(link).toHaveAttribute("href", `https://github.com/SSWConsulting/SSW.Products/commits/main/${DOC}`);
    expect(link.getAttribute("title")).toMatch(/^Created .+\nLast updated .+$/);
  });

  it("asks GitHub about this repo and the given path only", async () => {
    mockGitHub({ "1": [], "100": [] });

    await GitHubMetadata({ path: DOC });

    for (const [url] of (global.fetch as jest.Mock).mock.calls) {
      const { origin, pathname, searchParams } = new URL(url);
      expect(`${origin}${pathname}`).toBe("https://api.github.com/repos/SSWConsulting/SSW.Products/commits");
      expect(searchParams.get("path")).toBe(DOC);
    }
  });

  it("still shows the line when only the history call fails", async () => {
    global.fetch = jest.fn(async (url: string) =>
      new URL(url).searchParams.get("per_page") === "1"
        ? { ok: true, status: 200, json: async () => [commit("Jane Doe", "2026-12-01T00:00:00Z")] }
        : { ok: false, status: 500, json: async () => ({}) },
    ) as unknown as typeof fetch;

    render(await GitHubMetadata({ path: DOC }));

    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See history" }).getAttribute("title")).toMatch(/^Last updated /);
  });

  it.each([
    ["the file has no commits", { "1": [], "100": [] }, true],
    ["GitHub refuses the request", {}, false],
  ])("renders nothing when %s", async (_, responses, ok) => {
    mockGitHub(responses, ok);

    expect(await GitHubMetadata({ path: DOC })).toBeNull();
  });
});
