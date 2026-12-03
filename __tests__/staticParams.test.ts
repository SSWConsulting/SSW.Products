import { staticParamsFromConnection } from "@utils/staticParams";

const edge = (breadcrumbs: string[], filename: string) => ({
  node: { _sys: { breadcrumbs, filename } },
});

describe("staticParamsFromConnection", () => {
  it("maps edges to locale/product/leaf params", () => {
    expect(
      staticParamsFromConnection([edge(["YakShaver", "home"], "home")], ({ filename }) => ({
        filename,
      }))
    ).toEqual([{ locale: "en", product: "YakShaver", filename: "home" }]);
  });

  it("detects zh from the second breadcrumb", () => {
    expect(
      staticParamsFromConnection([edge(["YakShaver", "zh", "home"], "home")], ({ filename }) => ({
        filename,
      }))
    ).toEqual([{ locale: "zh", product: "YakShaver", filename: "home" }]);
  });

  it("returns an empty leaf for index pages", () => {
    expect(
      staticParamsFromConnection(
        [edge(["SSW", "home"], "home")],
        () => ({})
      )
    ).toEqual([{ locale: "en", product: "SSW" }]);
  });

  it("dedupes repeated locale/product/leaf combinations", () => {
    const edges = [edge(["YakShaver", "blog", "a"], "a"), edge(["YakShaver", "blog", "a"], "a")];
    expect(
      staticParamsFromConnection(edges, () => ({}))
    ).toEqual([{ locale: "en", product: "YakShaver" }]);
  });

  it("keeps en and zh variants of the same page", () => {
    const edges = [edge(["YakShaver", "home"], "home"), edge(["YakShaver", "zh", "home"], "home")];
    expect(
      staticParamsFromConnection(edges, ({ filename }) => ({ filename }))
    ).toEqual([
      { locale: "en", product: "YakShaver", filename: "home" },
      { locale: "zh", product: "YakShaver", filename: "home" },
    ]);
  });

  it("skips edges without a product or a null leaf", () => {
    const edges = [
      edge([], "orphan"),
      { node: { _sys: {} } },
      edge(["YakShaver", "home"], "home"),
    ];
    expect(
      staticParamsFromConnection(edges, ({ filename }) => (filename ? { filename } : null))
    ).toEqual([{ locale: "en", product: "YakShaver", filename: "home" }]);
  });

  it("supports array leaves like the docs slug segments", () => {
    expect(
      staticParamsFromConnection(
        [edge(["TimePro", "invoices", "add-discount"], "add-discount")],
        ({ breadcrumbs }) => {
          const slug = breadcrumbs.slice(1).join("/");
          return slug ? { slug: slug.split("/") } : null;
        }
      )
    ).toEqual([
      { locale: "en", product: "TimePro", slug: ["invoices", "add-discount"] },
    ]);
  });
});
