import { pageTitle } from "@utils/setPageMetaData";

describe("pageTitle", () => {
  it("prefixes the product name", () => {
    expect(pageTitle("Pricing - Simple, Transparent Plans", "EagleEye")).toBe(
      "EagleEye - Pricing - Simple, Transparent Plans"
    );
  });

  it("adds the page area after the product name", () => {
    expect(pageTitle("Getting Started", "EagleEye", "Docs")).toBe(
      "EagleEye Docs - Getting Started"
    );
  });

  it("doesn't repeat a product name the title already starts with", () => {
    expect(
      pageTitle(
        "EagleEye – AI-Powered Insights to Boost Development Productivity",
        "EagleEye"
      )
    ).toBe("EagleEye – AI-Powered Insights to Boost Development Productivity");
  });

  it("still prefixes a title that only starts with a longer word", () => {
    expect(pageTitle("EagleEyed reviews", "EagleEye")).toBe(
      "EagleEye - EagleEyed reviews"
    );
  });

  it("uses the product and area alone when there's no title", () => {
    expect(pageTitle(undefined, "EagleEye", "Docs")).toBe("EagleEye Docs");
  });

  it("returns the title alone without a product", () => {
    expect(pageTitle("About")).toBe("About");
  });
});
