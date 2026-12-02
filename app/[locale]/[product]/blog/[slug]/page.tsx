import client from "@tina/__generated__/client";
import { getAllConnectionEdges } from "@utils/tina";
import { setPageMetadata } from "@utils/setPageMetaData";
import { getBlogWithFallback } from "@utils/i18n";
import getBlogPageData from "@utils/pages/getBlogPageData";
import ClientFallbackPage from "@app/client-fallback-page";
import NotFoundError from "@/errors/not-found";
import { BlogPageShared, BlogPageSharedProps } from "./blog-shared";
import { staticParamsFromConnection } from "@utils/staticParams";

interface BlogPostProps {
  params: Promise<{
    locale: string;
    slug: string;
    product: string;
  }>;
}

export async function generateMetadata({ params }: BlogPostProps) {
  const { locale, slug, product } = await params;

  try {
    const res = await getBlogWithFallback({ product, slug, locale });

    if (!res?.data?.blogs) {
      return null;
    }

    const metadata = await setPageMetadata(res?.data?.blogs?.seo, product, "Blog");

    // Without an explicit Open Graph image in the CMS, let the generated
    // opengraph-image route (banner + author photo) take over
    if (!res?.data?.blogs?.seo?.openGraphImage && metadata.openGraph) {
      delete metadata.openGraph.images;
    }
    return metadata;
  } catch (error) {
    if (error instanceof NotFoundError) {
      return {};
    }
    throw error;
  }
}

export async function generateStaticParams() {
  const edges = await getAllConnectionEdges(
    (vars) => client.queries.blogsConnection(vars),
    "blogsConnection"
  );
  return staticParamsFromConnection(edges, ({ filename }) =>
    filename ? { slug: filename } : null
  );
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { locale, slug, product } = await params;
  try {
    const data = await getBlogPageData({ product, slug, locale });
    return <BlogPageShared {...data} />;
  } catch (error) {
    if (error instanceof NotFoundError) {
      return (
        <ClientFallbackPage<BlogPageSharedProps>
          product={product}
          relativePath={slug}
          query={"getBlogPageData"}
          Component={BlogPageShared}
        />
      );
    }
    throw error;
  }
}
