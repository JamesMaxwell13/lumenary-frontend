const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";
const API_ORIGIN = new URL(API_BASE_URL).origin;

export function mediaUrl(value: string | null) {
  if (!value) return null;
  if (value.startsWith("http")) return value;
  return `${API_ORIGIN}${value}`;
}

export type HomePayload = {
  hero: {
    title: string;
    title_mobile: string;
    text: string;
    tags: string;
    image: string | null;
    video_preview: string | null;
    video_url: string;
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
  };
  rental: {
    title: string;
    search_label: string;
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
  video_preview: string | null;
  video_url: string;
  short_caption: string;
  is_featured: boolean;
};

export type GalleryImage = {
  image: string | null;
  caption: string;
  sort_order: number;
};

export type ProjectDetail = Project & {
  description: string;
  client: string;
  production_year: number | null;
  role: string;
  detail_title: string;
  detail_text: string;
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

export type RentalAttributeValue = {
  name: string;
  slug: string;
  type: string;
  unit: string;
  value: string | number | boolean | null;
};

export type RentalItemDetail = RentalItem & {
  description: string;
  detail_description: string;
  seo_title: string;
  seo_description: string;
  gallery: GalleryImage[];
  attributes: RentalAttributeValue[];
};

export type ContactsPayload = {
  section_title: string;
  email: string;
  phone: string;
  address: string;
  telegram: string;
  instagram: string;
  youtube: string;
  form: {
    title: string;
    fields: Record<"name" | "phone" | "email" | "message", { label: string; placeholder: string }>;
  };
};

type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

async function request<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });

  return requestUrl<T>(url.toString());
}

async function requestUrl<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API ${response.status}: ${new URL(url).pathname}`);
  }
  return response.json() as Promise<T>;
}

async function requestAllPages<T>(path: string, params?: Record<string, string>) {
  const firstPage = await request<Paginated<T>>(path, params);
  const results = [...firstPage.results];
  let next = firstPage.next;

  while (next) {
    const page = await requestUrl<Paginated<T>>(next);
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

export async function getProjects(category?: string) {
  return requestAllPages<Project>("/projects/", category ? { category } : undefined);
}

export function getProject(slug: string) {
  return request<ProjectDetail>(`/projects/${slug}/`);
}

export function getRentalCategories() {
  return request<RentalCategory[]>("/rental/categories/");
}

export async function getRentalItems(params?: { category?: string; search?: string }) {
  return requestAllPages<RentalItem>("/rental/items/", params);
}

export function getRentalItem(slug: string) {
  return request<RentalItemDetail>(`/rental/items/${slug}/`);
}
