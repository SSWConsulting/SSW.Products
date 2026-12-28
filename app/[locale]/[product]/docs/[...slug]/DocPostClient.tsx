"use client";
import * as SearchBox from "@comps/search/SearchBox";
import { TableOfContents } from "@comps/TableOfContents";
import { Docs, DocsTableOfContents } from "@tina/__generated__/types";
import { DocAndBlogMarkdownStyle } from "@tina/tinamarkdownStyles/DocAndBlogMarkdownStyle";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { docSlugFromBreadcrumbs } from "@utils/docPath";
import { useTina } from "tinacms/dist/react";
import { TinaMarkdown } from "tinacms/dist/rich-text";
import TableOfContentsClient from "./TableOfContentsClient";
import Collapsible, { CollapsibleProps } from "@comps/Collapsible";
import OutlineBox from "@comps/OutlineBox";
import PaginationLinksClient, { PaginationLinksClientProps } from "./PaginationLinksClient";
import GoogleStructuredDataScript from "@comps/GoogleStructuredDataScript";
import Breadcrumbs from "@comps/shared/Breadcrumbs";

interface DocPostClientProps {
  query: string;
  variables: object;
  pageData: { docs: Docs };
  tableOfContentsData: DocsTableOfContents;
  paginationData: PaginationLinksClientProps;
  /** Server-rendered "Last updated" line; absent on the client fallback. */
  lastUpdated?: ReactNode;
}

// The title of the section (navigation group) that contains the current doc
const useDocSectionTitle = (tableOfContentsData: DocsTableOfContents) => {
  const params = useParams<{ slug?: string[] }>();
  const activeSlug = params.slug?.join("/") ?? "";

  const section = tableOfContentsData.parentNavigationGroup?.find((group) =>
    group?.items?.some(
      (item) => docSlugFromBreadcrumbs(item?.slug?._sys?.breadcrumbs) === activeSlug
    )
  );
  return section?.title ?? null;
};

const DocBreadcrumbs = ({
  tableOfContentsData,
}: {
  tableOfContentsData: DocsTableOfContents;
}) => (
  <Breadcrumbs kind="docs" section={useDocSectionTitle(tableOfContentsData)} />
);

export default function DocPostClient({
  query,
  variables,
  pageData,
  tableOfContentsData,
  paginationData,
  lastUpdated,
}: DocPostClientProps) {
  const { data } = useTina<{ docs: Docs }>({
    query,
    variables,
    data: pageData,
  });

  if (!data?.docs) {
    return <p className="text-center text-white">No content available.</p>;
  }

  const { title, body } = data.docs;

  const components = {
    ...DocAndBlogMarkdownStyle,
    OutlineBox,
    Collapsible: (props: CollapsibleProps) => <Collapsible {...props} />,
  };

  return (
  <>
  <GoogleStructuredDataScript jsonString={data.docs.seo?.googleStructuredData} />
    <div className="mx-auto text-white">
      <div className="md:hidden mb-4 -mx-4">
        <TableOfContents.Root>
          <div className="flex items-center gap-2 border-y border-white/10 py-3 px-4">
            <TableOfContents.Button />
            <SearchBox.Trigger className="mb-0 flex-1" />
          </div>
          <TableOfContents.Popover>
            <TableOfContentsClient tableOfContentsData={tableOfContentsData} />
          </TableOfContents.Popover>
        </TableOfContents.Root>
      </div>
      <div className="flex flex-col gap-2 mb-8">
        <div className="mb-4">
          <DocBreadcrumbs tableOfContentsData={tableOfContentsData} />
        </div>
        {/* the doc page title - its own h1 so the page has one (was an h2) */}
        <h1 className="text-3xl font-semibold text-ssw-red">{title}</h1>
        {lastUpdated}
      </div>
      <div className="text-base mb-12">
        {body && (
          <TinaMarkdown content={body} components={components} />
        )}
      </div>
    </div>

      <PaginationLinksClient
        prev={paginationData.prev}
        next={paginationData.next}
      />
    </>
  );
}
