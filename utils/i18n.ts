import { headers } from 'next/headers';
import { notFound } from "next/navigation";
import client from "../tina/__generated__/client";
import NotFoundError from '@/errors/not-found';

// Mirrors the header precedence used in middleware.ts so server components can resolve
// the same hostname the rewrite logic saw. Needed because the .cn domains serve Chinese
// content on unprefixed paths, which is only distinguishable by host.
export async function getHostname(): Promise<string> {
  const headersList = await headers();
  return headersList.get('x-original-host') || headersList.get('host') || '';
}

// Server-side counterpart of useContextualLink, for redirects issued before any
// component renders. The .cn domains take their locale from the host and serve
// Chinese content on unprefixed paths, so only the /zh routes need the prefix.
export async function withLocalePrefix(href: string, locale: string): Promise<string> {
  if (locale !== 'zh' || href.startsWith('/zh/')) return href;
  const hostname = await getHostname();
  return hostname.endsWith('.cn') ? href : `/zh${href}`;
}

export function getRelativePath(product: string, filename: string, locale: string): string {
  return locale === 'zh' ? `${product}/zh/${filename}.json` : `${product}/${filename}.json`;
}

const defaultBranch =
  process.env.GITHUB_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.HEAD ||
  "main";

export async function getPageWithFallback({
  product,
  filename,
  locale = 'en',
  revalidate,
  branch = defaultBranch
}: {
  product: string,
  filename: string,
  locale?: string,
  revalidate?: number,
  branch?: string
}) {
      // Cache Tina queries on the live site only: in `pnpm dev` the cache would hide content edits until a restart
      const revalidateOptions = revalidate && process.env.NODE_ENV === "production" ? {next: { revalidate }} : {}
      const options = {
        fetchOptions: {
          headers: {
            "x-branch": branch,
          },
          ...revalidateOptions

        }
      }
  try {
    let relativePath: string;
    
    if (locale === 'zh') {
      relativePath = `${product}/zh/${filename}.json`;
      try {
        const res = await client.queries.pages(
          { relativePath },
          options
        );
        return {
          query: res.query,
          data: res.data,
          variables: res.variables,
        };
      } catch (error) {
        console.log(`Chinese version not found, falling back to English for ${product}/${filename}`);
      }
    }
    
    relativePath = `${product}/${filename}.json`;
    const res = await client.queries.pages(
      { relativePath },
      options
    );
    return {
      query: res.query,
      data: res.data,
      variables: res.variables,
    };
  } catch (error) {
    throw new NotFoundError("page not found ")
  }
}

export async function getBlogIndexWithFallback(
  product: string,
  locale: string = 'en',
  options?: {
    fetchOptions?: {
      next?: {
        revalidate?: number;
      };
    };
  }
) {
  try {
    let relativePath: string;
    
    if (locale === 'zh') {
      relativePath = `${product}/zh/blog/index.json`;
      
      try {
        const res = await client.queries.blogsIndex(
          { relativePath },
          options
        );
        return res;
      } catch (error) {
        console.log(`Chinese blog index not found, falling back to English for ${product}`);
      }
    }
    
    relativePath = `${product}/blog/index.json`;
    const res = await client.queries.blogsIndex(
      { relativePath },
      options
    );
    return res;
  } catch (error) {
    console.error("Error fetching blog index data:", error);
    notFound();
  }
}

export async function getBlogWithFallback({product, slug, locale = 'en', revalidate, branch}:
  {product: string,
  slug: string,
  locale?: string,
  revalidate?: number,
  branch?: string

  }
) {
  try {
    let relativePath: string;

    const revalidateOptions = revalidate && process.env.NODE_ENV === "production" ? {next: { revalidate }} : {}
    const branchOptions = branch? { headers: { "x-branch": branch } } : {}
    const fetchOptions = branch || revalidate? { fetchOptions: {...branchOptions, ...revalidateOptions}} : {}

    if (locale === 'zh') {
      relativePath = `${product}/zh/${slug}.mdx`;
      
      try {
        const res = await client.queries.blogs({ relativePath, }, fetchOptions);
        if (res?.data?.blogs) {
          return res;
        }
      } catch (error) {
        console.log(`Chinese blog post not found, falling back to English for ${product}/${slug}`);
      }
    }

    
    relativePath = `${product}/${slug}.mdx`;
    const res = await client.queries.blogs(
      { relativePath },
      fetchOptions
    );
    
    if (!res?.data?.blogs) {
      return null;
    }
    
    return res;
  } catch (error) {
    throw new NotFoundError("Blog post not found ");
  }
}

export async function getNavigationBarWithFallback(
  product: string,
  locale: string = 'en',
  options?: {
    fetchOptions?: {
      next?: {
        revalidate?: number;
      };
    };
  }
) {
  try {
    let relativePath: string;
    
    if (locale === 'zh') {
      relativePath = `${product}/zh/${product}-NavigationBar.json`;
      
      try {
        const res = await client.queries.navigationBar(
          { relativePath },
          options
        );
        return res;
      } catch (error) {
        console.log(`Chinese navigation bar not found, falling back to English for ${product}`);
      }
    }
    
    relativePath = `${product}/${product}-NavigationBar.json`;
    const res = await client.queries.navigationBar(
      { relativePath },
      options
    );
    return res;
  } catch (error) {
    console.error("Error fetching navigation bar:", error);
    return null;
  }
}

export async function getFooterWithFallback(
  product: string,
  locale: string = 'en',
  options?: {
    fetchOptions?: {
      next?: {
        revalidate?: number;
      };
    };
  }
) {
  try {
    let relativePath: string;
    
    if (locale === 'zh') {
      relativePath = `${product}/zh/${product}-Footer.json`;
      
      try {
        const res = await client.queries.footer(
          { relativePath },
          options
        );
        return res;
      } catch (error) {
        console.log(`Chinese footer not found, falling back to English for ${product}`);
      }
    }
    
    relativePath = `${product}/${product}-Footer.json`;
    const res = await client.queries.footer(
      { relativePath },
      options
    );
    return res;
  } catch (error) {
    console.error("Error fetching footer:", error);
    return null;
  }
}

export async function getPrivacyWithFallback(
  product: string,
  locale: string = 'en',
  options?: {
    fetchOptions?: {
      next?: {
        revalidate?: number;
      };
    };
  }
) {
  try {
    let relativePath: string;
    
    if (locale === 'zh') {
      relativePath = `${product}/zh/index.mdx`;
      
      try {
        const res = await client.queries.privacy(
          { relativePath },
          options
        );
        return res;
      } catch (error) {
        console.log(`Chinese privacy policy not found, falling back to English for ${product}`);
      }
    }
    
    relativePath = `${product}/index.mdx`;
    const res = await client.queries.privacy(
      { relativePath },
      options
    );
    return res;
  } catch (error) {
    console.error("Error fetching privacy policy:", error);
    notFound();
  }
}
