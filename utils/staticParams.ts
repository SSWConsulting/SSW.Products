import { localeFromBreadcrumbs, type Locale } from "@utils/localeFromBreadcrumbs";

// Minimal shape of a Tina connection edge - enough to derive route params.
export interface EdgeLike {
  node?: {
    _sys?: {
      breadcrumbs?: string[] | null;
      filename?: string | null;
    } | null;
  } | null;
}

export type StaticParamLeaf = Record<string, string | string[]>;
export type StaticParam = { locale: Locale; product: string } & StaticParamLeaf;

/**
 * Maps a connection's edges into `generateStaticParams` entries for the
 * `app/[locale]/[product]/**` route tree.
 *
 * Every entry gets `locale` (from the breadcrumbs - zh content lives under
 * `<product>/zh/`) and `product` (the first breadcrumb). The caller supplies a
 * `leaf` function that returns the route's remaining params from the edge
 * (e.g. `{ slug }` for blog posts, `{}` for index pages), or `null` to skip the
 * edge. Duplicate entries are dropped so a collection listing the same page
 * twice - or a `*Connection` that repeats a breadcrumb - emits one param.
 */
export function staticParamsFromConnection<E extends EdgeLike>(
  edges: E[],
  leaf: (sys: { breadcrumbs: string[]; filename: string }) => StaticParamLeaf | null
): StaticParam[] {
  const seen = new Set<string>();
  const params: StaticParam[] = [];

  for (const edge of edges) {
    const sys = edge?.node?._sys;
    const breadcrumbs = sys?.breadcrumbs ?? [];
    const product = breadcrumbs[0];
    if (!product) continue;

    const leafParams = leaf({ breadcrumbs, filename: sys?.filename ?? "" });
    if (!leafParams) continue;

    const locale = localeFromBreadcrumbs(breadcrumbs);
    const key = `${locale}/${product}/${Object.values(leafParams).join("/")}`;
    if (seen.has(key)) continue;
    seen.add(key);

    params.push({ locale, product, ...leafParams });
  }

  return params;
}
