const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api/v1").replace(/\/+$/, "");

export function mediaUrl(value: string | null) {
  if (!value) return null;
  if (value.startsWith("http")) return value;
  if (value.startsWith("//")) return `${typeof window === "undefined" ? "https:" : window.location.protocol}${value}`;
  return value;
}

export type VideoStatus = {
  source: "none" | "file" | "external";
  storage: string;
  exists: boolean;
  size: number | null;
  upload_percent: number;
  is_complete: boolean;
};

export type VideoProvider = "none" | "file" | "direct_mp4" | "youtube" | "vimeo";

export type HomePayload = {
  seo: { title: string; description: string };
  hero: {
    title: string;
    title_mobile: string;
    text: string;
    tags: string;
    image: string | null;
    video_url: string;
    video_provider: VideoProvider;
    video_embed_url: string | null;
    video_status: VideoStatus;
  };
  navigation: {
    about: string;
    services: string;
    projects: string;
    rental: string;
    contacts: string;
  };
  services: {
    title: string;
    intro: string;
    items: ServiceBlock[];
  };
  projects: {
    title: string;
    page_intro: string;
    seo_title: string;
    seo_description: string;
    cta_title: string;
    cta_text: string;
  };
  rental: {
    title: string;
    search_label: string;
    page_intro: string;
    seo_title: string;
    seo_description: string;
    cta_title: string;
    cta_text: string;
  };
};

export type ServiceBlock = {
  title: string;
  text: string;
  sort_order: number;
};

export type ProjectCategory = {
  title: string;
  slug: string;
  sort_order: number;
};

export type Project = {
  title: string;
  slug: string;
  category: ProjectCategory;
  cover_image: string | null;
  video_url: string;
  video_provider: VideoProvider;
  video_embed_url: string | null;
  video_status: VideoStatus;
  short_caption: string;
  is_featured: boolean;
};

export type GalleryImage = {
  image: string | null;
  thumbnail?: string | null;
  caption: string;
  sort_order: number;
};

export type ProjectDetail = Project & {
  cover_image_original: string | null;
  description: string;
  facts: { label: string; value: string }[];
  seo_title: string;
  seo_description: string;
  published_at: string;
  gallery: GalleryImage[];
};

export type RentalCategory = {
  title: string;
  slug: string;
  sort_order: number;
  children: RentalCategory[];
};

export type RentalItem = {
  title: string;
  slug: string;
  category: {
    title: string;
    slug: string;
    parent_slug: string | null;
    sort_order: number;
  };
  short_description: string;
  price: string | null;
  price_on_request: boolean;
  price_unit: string;
  main_image: string | null;
  status: "available" | "unavailable";
};

export type RentalItemDetail = RentalItem & {
  main_image_original: string | null;
  description: string;
  seo_title: string;
  seo_description: string;
  gallery: GalleryImage[];
  facts: { label: string; value: string }[];
};

export type BootstrapData = {
  home: HomePayload;
  contacts: ContactsPayload;
  projectCategories: ProjectCategory[];
  projects: Project[];
  featuredProjects: Project[];
  rentalCategories: RentalCategory[];
  rentalPreviewItems: RentalItem[];
  rentalCatalogItems?: RentalItem[];
  projectDetail?: ProjectDetail;
  rentalDetail?: RentalItemDetail;
  notFoundPath?: string;
};

export type ContactsPayload = {
  section_title: string;
  section_intro: string;
  email: string;
  phone: string;
  address: string;
  telegram: string;
  instagram: string;
  youtube: string;
  footer_legal_text: string;
};

type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

async function request<T>(path: string, params?: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });

  return requestUrl<T>(url.toString(), signal);
}

async function requestUrl<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`API ${response.status}: ${new URL(url).pathname}`);
  }
  return response.json() as Promise<T>;
}

async function requestAllPages<T>(path: string, params?: Record<string, string>, signal?: AbortSignal) {
  const firstPage = await request<Paginated<T>>(path, params, signal);
  const results = [...firstPage.results];
  let next = firstPage.next;

  while (next) {
    const page = await requestUrl<Paginated<T>>(next, signal);
    results.push(...page.results);
    next = page.next;
  }

  return results;
}

export function getHome() {
  return request<HomePayload>("/pages/home/");
}

export function getContacts() {
  return request<ContactsPayload>("/pages/contacts/");
}

export function getProjectCategories() {
  return request<ProjectCategory[]>("/projects/categories/");
}

export async function getProjects(category?: string, featured = false, signal?: AbortSignal) {
  const params: Record<string, string> = {};
  if (category) params.category = category;
  if (featured) params.featured = "true";
  return requestAllPages<Project>("/projects/", params, signal);
}

export function getProject(slug: string, signal?: AbortSignal) {
  return request<ProjectDetail>(`/projects/${slug}/`, undefined, signal);
}

export function getRentalCategories() {
  return request<RentalCategory[]>("/rental/categories/");
}

export async function getRentalItems(params?: { category?: string; search?: string }, signal?: AbortSignal) {
  return requestAllPages<RentalItem>("/rental/items/", params, signal);
}

export function getRentalItem(slug: string, signal?: AbortSignal) {
  return request<RentalItemDetail>(`/rental/items/${slug}/`, undefined, signal);
}
