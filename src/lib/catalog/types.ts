export interface CatalogCategory {
  id: string;
  parent_id: string | null;
  name_fr: string;
  name_ar: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
}

export interface CatalogBrand {
  id: string;
  name_fr: string;
  name_ar: string;
  slug: string;
  logo_url: string | null;
}

export interface CatalogImage {
  id: string;
  alt_text_fr: string | null;
  alt_text_ar: string | null;
  sort_order: number;
  is_primary: boolean;
  url: string | null;
}

export interface CatalogVariant {
  id: string;
  name_fr: string;
  name_ar: string;
  regular_price: number;
  discounted_price: number | null;
  sort_order: number;
  available: boolean;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  product_type: "simple" | "variable";
  name_fr: string;
  name_ar: string;
  short_description_fr: string | null;
  short_description_ar: string | null;
  description_fr: string | null;
  description_ar: string | null;
  country_of_origin: string | null;
  ingredients_fr: string | null;
  ingredients_ar: string | null;
  usage_instructions_fr: string | null;
  usage_instructions_ar: string | null;
  safety_warnings_fr: string | null;
  safety_warnings_ar: string | null;
  technical_specifications: Record<string, unknown>;
  regular_price: number | null;
  discounted_price: number | null;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  available: boolean;
  brand: CatalogBrand | null;
  category: CatalogCategory | null;
  images: CatalogImage[];
  variants: CatalogVariant[];
}

export interface PublicCatalog {
  status: "ready" | "unconfigured" | "unavailable";
  categories: CatalogCategory[];
  brands: CatalogBrand[];
  products: CatalogProduct[];
}