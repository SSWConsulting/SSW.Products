import { getPageWithFallback, getRelativePath } from "@utils/i18n";

const defaultBranch =
  process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || process.env.HEAD || "main";

const getPageData = async ({
  product,
  filename,
  locale = "en",
  branch = defaultBranch,
}: {
  product: string;
  filename: string;
  locale?: string;
  branch?: string;
}) => {
  // 1h so the [filename] route's `revalidate = 3600` isn't capped by a shorter
  // fetch-level revalidate (Next uses the lowest revalidate across the route).
  const fileData = await getPageWithFallback({ product, filename, locale, revalidate: 3600, branch });
  const relativePath = getRelativePath(product, filename, locale);

  const filteredBlocks =
    fileData.data.pages.pageBlocks?.filter(
      (block) => block !== null && block !== undefined,
    ) ?? null;
  fileData.data.pages.pageBlocks = filteredBlocks;
  return { ...fileData, relativePath };
};

export default getPageData;
