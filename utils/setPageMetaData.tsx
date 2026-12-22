import type { Metadata } from "next";

// "EagleEye - Pricing", or "EagleEye Docs - Getting Started" for a docs/blog area.
// A title that already leads with the product name is used as is, so it doesn't
// read "EagleEye - EagleEye – ...".
export function pageTitle(
  seoTitle?: string | null,
  product?: string,
  pageArea?: string
): string | undefined {
  if (!product) return seoTitle ?? undefined;
  const prefix = [product, pageArea].filter(Boolean).join(" ");
  if (!seoTitle) return prefix;
  if (seoTitle === product || seoTitle.startsWith(`${product} `)) return seoTitle;
  return `${prefix} - ${seoTitle}`;
}

// fallbackTitle covers docs and posts saved without SEO fields
export async function setPageMetadata(
  seo: any,
  product?: string,
  pageArea?: string,
  fallbackTitle?: string
): Promise<Metadata> {
  const title = seo?.title || fallbackTitle;
  return {
    title: pageTitle(title, product, pageArea),
    description: seo?.description,
    openGraph: {
      siteName: product,
      type: pageArea === "Blog" ? "article" : "website",
      title: seo?.openGraphTitle || title || "",
      description: seo?.openGraphDescription || seo?.description || "",
      images: seo?.openGraphImage || `/default-images/${product}-og.png`,
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

// TODO: Reimplement usage when we know what structure types we want to use ** confirm with Rick **
// export async function setPageStructuredData(structuredData: any, product?: string){

//   const schema = {
//     "@context": `${structuredData.context}`,
//     "@type": `${structuredData.type}`,
//     "name": `${structuredData.name} ` || `${product}`,
//     "applicationCategory": `${structuredData.applicationCategory}` || "WebApplication",
//     "operatingSystem": `${structuredData.operatingSystem}` || "ALL",
//     "offers": {
//       "@type": "offer",
//       "price": "0",
//       "priceCurrency": "USD"
//     }
//   }
//   return schema;
// }
