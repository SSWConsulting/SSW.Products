import HomePageClient from "@comps/shared/HomePageClient";
import ProductBackground from "@comps/shared/ProductBackground";
import client from "@tina/__generated__/client";
import { getAllConnectionEdges } from "@utils/tina";
import { setPageMetadata } from "@utils/setPageMetaData";
import { getPageWithFallback, getRelativePath } from "@utils/i18n";
import { staticParamsFromConnection } from "@utils/staticParams";

interface ProductPageProps {
  params: Promise<{ locale: string; product: string }>;
}

export async function generateMetadata({ params }: ProductPageProps) {
  const { locale, product } = await params;
  const productData = await getPageWithFallback({ product, filename: "home", locale });
  return setPageMetadata(productData.data?.pages?.seo, product);
}

export async function generateStaticParams() {
  const edges = await getAllConnectionEdges(
    (vars) => client.queries.pagesConnection(vars),
    "pagesConnection"
  );
  return staticParamsFromConnection(edges, () => ({}));
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale, product } = await params;
  const productData = await getPageWithFallback({ product, filename: "home", locale });
  const relativePath = getRelativePath(product, "home", locale);

  return (
    <div>
      <ProductBackground product={product} />
      <HomePageClient
        query={productData.query}
        data={productData.data}
        variables={{ relativePath }}
      />
    </div>
  );
}

export const revalidate = 3600;
