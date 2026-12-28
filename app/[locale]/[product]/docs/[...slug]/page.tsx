import { findMovedDocSlug, getDocPost } from "@utils/fetchDocs";
import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import client from "@tina/__generated__/client";
import { withLocalePrefix } from "@utils/i18n";
import { docSlugFromBreadcrumbs } from "@utils/docPath";
import { getAllConnectionEdges } from "@utils/tina";
import { setPageMetadata } from "@utils/setPageMetaData";
import DocPostClient from "./DocPostClient";
import GitHubMetadata from "@utils/githubMetadata";
import getDocPageData from "@utils/pages/getDocPageData";
import ClientFallbackPage from "@app/client-fallback-page";
import NotFoundError from "@/errors/not-found";
import { staticParamsFromConnection } from "@utils/staticParams";

interface DocPostProps {
  params: Promise<{
    locale: string;
    slug: string[];
    product: string;
  }>;
}

interface DocPostMetadataProps {
  params: Promise<{
    locale: string;
    slug: string[];
    product: string;
  }>;
}

export async function generateMetadata({ params }: DocPostMetadataProps) {
  const { locale, product, slug } = await params;
  try {
    const docs = await getDocPost({ product, slug: slug.join("/"), locale });
    return setPageMetadata(docs?.docs?.seo, product, "Docs", docs?.docs?.title);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return {};
    }
    throw error;
  }
}

export async function generateStaticParams() {
  const edges = await getAllConnectionEdges(
    (vars) => client.queries.docsConnection(vars),
    "docsConnection"
  );
  return staticParamsFromConnection(edges, ({ breadcrumbs }) => {
    const slug = docSlugFromBreadcrumbs(breadcrumbs);
    return slug ? { slug: slug.split("/") } : null;
  });
}

export default async function DocPost({ params }: DocPostProps) {
  const { locale, slug: slugSegments, product } = await params;
  const slug = slugSegments.join("/");
  try {
    const documentData = await getDocPageData({ product, slug, locale });
    return (
      <DocPostClient
        {...documentData}
        lastUpdated={
          // The doc renders without waiting for GitHub; the line streams in.
          // The key stops React warning about a server element with no key.
          <Suspense key="last-updated" fallback={null}>
            <GitHubMetadata path={documentData.pageData.docs.id} className="text-sm text-gray-300" />
          </Suspense>
        }
      />
    );
  } catch (error) {
    if (error instanceof NotFoundError) {
      // The doc may just have been filed into a folder since this URL was
      // published. Send readers (and search engines) to where it lives now
      // rather than showing them a 404.
      const movedSlug = await findMovedDocSlug(product, slug);
      if (movedSlug) {
        permanentRedirect(await withLocalePrefix(`/docs/${movedSlug}`, locale));
      }

      return (
        <ClientFallbackPage
          product={product}
          relativePath={slug}
          query="getDocPageData"
          Component={DocPostClient}
        />
      );
    }
    throw error;
  }
}

// Add revalidation - page wouldn't update although GraphQL was updated. TODO: remove this once @wicksipedia created the global revalidation route.
export const revalidate = 3600;
