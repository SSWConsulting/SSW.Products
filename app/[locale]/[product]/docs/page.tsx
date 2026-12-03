import { notFound } from "next/navigation";
import client from "@tina/__generated__/client";
import { getAllConnectionEdges } from "@utils/tina";
import DocPost from "./[...slug]/page";
import { staticParamsFromConnection } from "@utils/staticParams";

interface DocsIndex {
  params: Promise<{ locale: string; product: string }>;
}

export async function generateMetadata({ params }: DocsIndex) {
  const { product } = await params;
  return {
    title: `${product} - Docs - Guides, References, and Resources`,
    description: `Find official documentation, guides, references, and resources to help you get the most out of ${product}.`,
    openGraph: {
      title: `${product} - Docs - Guides, References, and Resources`,
      description: `Find official documentation, guides, references, and resources to help you get the most out of ${product}.`,
      images: `./public/default-images/${product}-default.png`,
    },
  };
}

export async function generateStaticParams() {
  const edges = await getAllConnectionEdges(
    (vars) => client.queries.docsConnection(vars),
    "docsConnection"
  );
  return staticParamsFromConnection(edges, () => ({}));
}

export default async function DocsIndex({ params }: DocsIndex) {
  const { locale, product } = await params;
  const defaultSlug = ["introduction"];

  try {
    return <DocPost params={Promise.resolve({ locale, product, slug: defaultSlug })} />;
  } catch (error) {
    console.error("Error rendering doc post:", error);
    return notFound();
  }
}
