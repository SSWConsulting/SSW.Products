/**
 * @jest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GitHubMetadata from "@utils/githubMetadata";

const DOC = "content/docs/YakShaver/install.mdx";
const commit = (name: string, date: string) => ({ commit: { author: { name, date } } });

function mockGitHub(body: unknown, ok = true) {
  global.fetch = jest.fn(async () => ({
    ok,
    status: ok ? 200 : 403,
    json: async () => body,
  })) as unknown as typeof fetch;
}

function renderLine() {
  const client = new QueryClient();
  const { container } = render(
    <QueryClientProvider client={client}>
      <GitHubMetadata path={DOC} />
    </QueryClientProvider>,
  );
  // Resolves once the GitHub request has succeeded or failed
  const settled = () =>
    waitFor(() => expect(client.getQueryState(["github-commits", DOC])?.status).not.toBe("pending"));
  return { container, settled };
}

describe("GitHubMetadata", () => {
  afterEach(() => jest.restoreAllMocks());

  it("shows the latest author, when it was created and a link to the history", async () => {
    mockGitHub([commit("Jane Doe", "2026-12-15T12:00:00Z"), commit("Sam Roe", "2026-01-15T12:00:00Z")]);

    renderLine();

    expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "See history" });
    expect(link).toHaveAttribute("href", `https://github.com/SSWConsulting/SSW.Products/commits/main/${DOC}`);
    expect(link.getAttribute("title")).toMatch(/^Created Jan .+\nLast updated Dec .+$/);
  });

  it("asks GitHub directly, once, about this repo and path, with no token", async () => {
    mockGitHub([commit("Jane Doe", "2026-12-15T12:00:00Z")]);

    renderLine();
    await screen.findByText("Jane Doe");

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    const { origin, pathname, searchParams } = new URL(url);
    expect(`${origin}${pathname}`).toBe("https://api.github.com/repos/SSWConsulting/SSW.Products/commits");
    expect(searchParams.get("path")).toBe(DOC);
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("holds an empty line while GitHub is answering", async () => {
    mockGitHub([commit("Jane Doe", "2026-12-15T12:00:00Z")]);

    const { container } = renderLine();

    expect(container).not.toBeEmptyDOMElement();
    expect(container).toHaveTextContent(/^\s*$/);
    expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
  });

  it.each([
    ["the file has no commits", [], true],
    ["GitHub refuses the request", {}, false],
  ])("renders nothing when %s, without retrying", async (_, body, ok) => {
    mockGitHub(body, ok);

    const { container, settled } = renderLine();

    await settled();
    expect(container).toBeEmptyDOMElement();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
