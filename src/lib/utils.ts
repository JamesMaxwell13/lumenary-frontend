import type { ContactsPayload, GalleryImage, ProjectDetail, RentalItem, RentalItemDetail } from "../api";
import type { LightboxItem } from "../types";

export function rentalPhotos(item: RentalItemDetail): GalleryImage[] {
  const photos: GalleryImage[] = [];
  if (item.main_image) {
    photos.push({ image: item.main_image_original ?? item.main_image, thumbnail: item.main_image, caption: item.title, sort_order: -1 });
  }
  item.gallery.forEach((photo) => {
    if (photo.image && !photos.some((existing) => existing.image === photo.image)) {
      photos.push(photo);
    }
  });
  return photos;
}

export function projectMediaItems(project: ProjectDetail): LightboxItem[] {
  const videoUrl = project.video_url || null;
  const items: LightboxItem[] = [
    videoUrl
      ? {
          type: "video",
          src: videoUrl,
          poster: project.cover_image,
          videoProvider: project.video_provider,
          embedUrl: project.video_embed_url,
          label: project.title,
        }
      : {
          type: "image",
          src: project.cover_image_original ?? project.cover_image,
          label: project.title,
        },
  ];

  project.gallery.forEach((photo) => {
    items.push({
      type: "image",
      src: photo.image,
      label: photo.caption || project.title,
    });
  });

  return items;
}

export function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

export function formatPrice(item: RentalItem) {
  if (item.price_on_request || !item.price) return "Цена по запросу";
  return `${Number(item.price).toLocaleString("ru-RU")} BYN${item.price_unit ? ` / ${item.price_unit}` : ""}`;
}

export function mailto(contacts: ContactsPayload) {
  return contacts.email ? `mailto:${contacts.email}` : undefined;
}

export function phoneHref(contacts: ContactsPayload) {
  return contacts.phone ? `tel:${contacts.phone.replace(/[^\d+]/g, "")}` : undefined;
}

export function telegramHref(contacts: ContactsPayload) {
  return socialHref(contacts.telegram, "https://t.me/");
}

export function socialHref(value: string, base: string) {
  if (!value) return undefined;
  if (value.startsWith("http")) return value;
  return `${base}${value.replace("@", "")}`;
}

export function multilineText(value: string) {
  return value.replace(/\\n/g, "\n");
}
