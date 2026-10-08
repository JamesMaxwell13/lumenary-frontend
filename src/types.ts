import type { HOME_SECTION_KEYS } from "./lib/content";
import type { VideoProvider } from "./api";

export type NavigationKey = (typeof HOME_SECTION_KEYS)[number];
export type NavigationItem = {
  key: NavigationKey;
  label: string;
  to: string;
};

export type LightboxItem = {
  type: "image" | "video";
  src: string | null;
  poster?: string | null;
  videoProvider?: VideoProvider;
  embedUrl?: string | null;
  label: string;
};
