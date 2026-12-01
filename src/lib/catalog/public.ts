import "server-only";

import { getPublicSupabaseClient } from "@/lib/supabase/server";
import type {
  CatalogBrand,
  CatalogCategory,
  CatalogImage,
  CatalogProduct,
  CatalogVariant,
  PublicCatalog,
} from "./types";

const storageBucket = "fr-medic-catalog";
const signedUrlLifetimeSeconds = 15 * 60;

interface CatalogFilter {
  categorySlug?: string;
  productSlug?: string;
}

interface CategoryRow extends Omit<CatalogCategory, "image_url"> {
  image_path: string | null;
}

interface BrandRow extends Omit<CatalogBrand, "logo_url"> {
  logo_path: string | null;
}

interface ImageRow extends Omit<CatalogImage, "url"> {
  product_id: string;
  storage_path: string;
}

interface VariantRow extends Omit<CatalogVariant, "available"> {
  product_id: string;
}

interface ProductRow extends Omit<CatalogProduct, "brand" | "category" | "images" | "variants" | "available"> {
  brand_id: string | null;
  category_id: string;
  created_at: string;
}

interface AvailabilityRow {
  product_id: string;
  variant_id: string | null;
  available: boolean;
}

const emptyCatalog = (status: PublicCatalog["status"]): PublicCatalog => ({
  status,
  categories: [],
  brands: [],
  products: [],
});

export async function getPublicCatalog(filter: CatalogFilter = {}): Promise<PublicCatalog> {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return emptyCatalog("unconfigured");

  try {
    const [categoryResult, brandResult] = await Promise.all([
      supabase
        .from("categories")
        .select("id,parent_id,name_fr,name_ar,slug,image_path,sort_order")
        .eq("is_visible", true)
        .is("archived_at", null)
        .order("sort_order")
        .limit(100),
      supabase
        .from("brands")
        .select("id,name_fr,name_ar,slug,logo_path")
        .eq("is_active", true)
        .order("name_fr")
        .limit(100),
    ]);

    if (categoryResult.error || brandResult.error) {
      return emptyCatalog("unavailable");
    }

    const categoryRows = (categoryResult.data ?? []) as unknown as CategoryRow[];
    const brandRows = (brandResult.data ?? []) as unknown as BrandRow[];
    const selectedCategory = filter.categorySlug
      ? categoryRows.find((category) => category.slug === filter.categorySlug)
      : undefined;

    if (filter.categorySlug && !selectedCategory) {
      return { status: "ready", categories: categoryRows.map(({ image_path: _imagePath, ...category }) => ({ ...category, image_url: null })), brands: [], products: [] };
    }

    let productQuery = supabase
      .from("products")
      .select("id,slug,product_type,name_fr,name_ar,short_description_fr,short_description_ar,description_fr,description_ar,country_of_origin,ingredients_fr,ingredients_ar,usage_instructions_fr,usage_instructions_ar,safety_warnings_fr,safety_warnings_ar,technical_specifications,regular_price,discounted_price,is_featured,is_bestseller,is_new,brand_id,category_id,created_at")
      .eq("status", "published")
      .is("archived_at", null);

    if (filter.productSlug) productQuery = productQuery.eq("slug", filter.productSlug);
    if (selectedCategory) productQuery = productQuery.eq("category_id", selectedCategory.id);

    const productResult = await productQuery
      .order("created_at", { ascending: false })
      .limit(filter.productSlug ? 1 : 100);

    if (productResult.error) return emptyCatalog("unavailable");

    const productRows = (productResult.data ?? []) as unknown as ProductRow[];
    const productIds = productRows.map((product) => product.id);

    let imageRows: ImageRow[] = [];
    let variantRows: VariantRow[] = [];
    let availabilityRows: AvailabilityRow[] = [];

    if (productIds.length > 0) {
      const [imageResult, variantResult, availabilityResult] = await Promise.all([
        supabase
          .from("product_images")
          .select("id,product_id,storage_path,alt_text_fr,alt_text_ar,sort_order,is_primary")
          .in("product_id", productIds)
          .order("sort_order"),
        supabase
          .from("product_variants")
          .select("id,product_id,name_fr,name_ar,regular_price,discounted_price,sort_order")
          .in("product_id", productIds)
          .eq("is_active", true)
          .order("sort_order"),
        supabase.rpc("get_public_product_availability", { p_product_ids: productIds }),
      ]);

      if (imageResult.error || variantResult.error || availabilityResult.error) return emptyCatalog("unavailable");
      imageRows = (imageResult.data ?? []) as unknown as ImageRow[];
      variantRows = (variantResult.data ?? []) as unknown as VariantRow[];
      availabilityRows = (availabilityResult.data ?? []) as unknown as AvailabilityRow[];
    }

    const paths = [
      ...categoryRows.map((category) => category.image_path),
      ...brandRows.map((brand) => brand.logo_path),
      ...imageRows.map((image) => image.storage_path),
    ].filter((path): path is string => Boolean(path));
    const signedUrls = new Map<string, string>();

    if (paths.length > 0) {
      const result = await supabase.storage.from(storageBucket).createSignedUrls(
        [...new Set(paths)],
        signedUrlLifetimeSeconds,
      );

      if (!result.error) {
        for (const item of result.data ?? []) {
          if (item.path && item.signedUrl) signedUrls.set(item.path, item.signedUrl);
        }
      }
    }

    const categories: CatalogCategory[] = categoryRows.map(({ image_path, ...category }) => ({
      ...category,
      image_url: image_path ? signedUrls.get(image_path) ?? null : null,
    }));
    const brands: CatalogBrand[] = brandRows.map(({ logo_path, ...brand }) => ({
      ...brand,
      logo_url: logo_path ? signedUrls.get(logo_path) ?? null : null,
    }));
    const categoryById = new Map(categories.map((category) => [category.id, category]));
    const brandById = new Map(brands.map((brand) => [brand.id, brand]));
    const imagesByProduct = new Map<string, CatalogImage[]>();
    const variantsByProduct = new Map<string, CatalogVariant[]>();
    const availabilityById = new Map(availabilityRows.map((row) => [`${row.product_id}:${row.variant_id ?? "simple"}`, row.available]));

    for (const image of imageRows) {
      const images = imagesByProduct.get(image.product_id) ?? [];
      images.push({
        id: image.id,
        alt_text_fr: image.alt_text_fr,
        alt_text_ar: image.alt_text_ar,
        sort_order: image.sort_order,
        is_primary: image.is_primary,
        url: signedUrls.get(image.storage_path) ?? null,
      });
      imagesByProduct.set(image.product_id, images);
    }

    for (const variant of variantRows) {
      const variants = variantsByProduct.get(variant.product_id) ?? [];
      variants.push({
        id: variant.id,
        name_fr: variant.name_fr,
        name_ar: variant.name_ar,
        regular_price: variant.regular_price,
        discounted_price: variant.discounted_price,
        sort_order: variant.sort_order,
        available: availabilityById.get(`${variant.product_id}:${variant.id}`) ?? false,
      });
      variantsByProduct.set(variant.product_id, variants);
    }

    const products: CatalogProduct[] = productRows.map(({ brand_id, category_id, created_at: _createdAt, ...product }) => ({
      ...product,
      brand: brand_id ? brandById.get(brand_id) ?? null : null,
      category: categoryById.get(category_id) ?? null,
      images: imagesByProduct.get(product.id) ?? [],
      variants: variantsByProduct.get(product.id) ?? [],
      available: availabilityById.get(`${product.id}:simple`) ?? false,
    }));

    return { status: "ready", categories, brands, products };
  } catch {
    return emptyCatalog("unavailable");
  }
}

export async function getPublicProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const catalog = await getPublicCatalog({ productSlug: slug });
  return catalog.status === "ready" ? catalog.products[0] ?? null : null;
}