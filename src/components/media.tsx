import { useEffect, useState } from "react";
import { mediaUrl } from "../api";
import type { LightboxItem } from "../types";
import { wrapIndex } from "../lib/utils";

export function VideoSurface({
  image,
  label,
  href,
  size,
  showPlay = false,
  onClick,
}: {
  image: string | null;
  label: string;
  href?: string;
  size?: "large";
  showPlay?: boolean;
  onClick?: () => void;
}) {
  const content = showPlay ? <span className={size === "large" ? "play" : "play small"} aria-hidden="true" /> : null;
  const className = size === "large" ? "media-surface large" : "media-surface";
  const style = mediaUrl(image) ? { backgroundImage: `url(${mediaUrl(image)})` } : undefined;

  if (onClick) {
    return (
      <button className={`${className} surface-button`} type="button" style={style} onClick={onClick} aria-label={label}>
        {content}
      </button>
    );
  }

  if (href) {
    return (
      <a className={className} href={href} style={style} aria-label={label}>
        {content}
      </a>
    );
  }

  return (
    <div className={className} style={style} role="img" aria-label={label}>
      {content}
    </div>
  );
}

export function PhotoSurface({
  image,
  label,
  size,
  onClick,
}: {
  image: string | null;
  label: string;
  size?: "large";
  onClick?: () => void;
}) {
  const className = size === "large" ? "photo-surface large" : "photo-surface";
  const style = mediaUrl(image) ? { backgroundImage: `url(${mediaUrl(image)})` } : undefined;

  if (onClick) {
    return (
      <button className={`${className} surface-button`} type="button" style={style} onClick={onClick} aria-label={label} />
    );
  }

  return <div className={className} style={style} role="img" aria-label={label} />;
}

export function Lightbox({
  items,
  activeIndex,
  onClose,
}: {
  items: LightboxItem[];
  activeIndex: number | null;
  onClose: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(activeIndex ?? 0);
  const isOpen = activeIndex !== null && items.length > 0;

  useEffect(() => {
    if (activeIndex !== null) setCurrentIndex(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") setCurrentIndex((index) => wrapIndex(index - 1, items.length));
      if (event.key === "ArrowRight") setCurrentIndex((index) => wrapIndex(index + 1, items.length));
    }

    document.body.classList.add("has-lightbox");
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.classList.remove("has-lightbox");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, items.length, onClose]);

  if (!isOpen) return null;

  const currentItem = items[wrapIndex(currentIndex, items.length)];
  const currentSrc = currentItem.src ? mediaUrl(currentItem.src) : null;
  const currentPoster = currentItem.poster ? mediaUrl(currentItem.poster) : null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={currentItem.label}>
      <button className="lightbox-backdrop" type="button" aria-label="Закрыть просмотр" onClick={onClose} />
      <div className="lightbox-panel">
        <button className="lightbox-close" type="button" aria-label="Закрыть просмотр" onClick={onClose}>
          <span />
          <span />
        </button>
        {items.length > 1 ? (
          <>
            <button
              className="lightbox-nav previous"
              type="button"
              aria-label="Предыдущий файл"
              onClick={() => setCurrentIndex((index) => wrapIndex(index - 1, items.length))}
            >
              {"<"}
            </button>
            <button
              className="lightbox-nav next"
              type="button"
              aria-label="Следующий файл"
              onClick={() => setCurrentIndex((index) => wrapIndex(index + 1, items.length))}
            >
              {">"}
            </button>
          </>
        ) : null}
        <div className="lightbox-media">
          {currentItem.type === "video" && currentSrc ? (
            <VideoEmbed key={currentSrc} url={currentSrc} title={currentItem.label} poster={currentPoster} />
          ) : currentSrc ? (
            <img src={currentSrc} alt={currentItem.label} />
          ) : (
            <div className="lightbox-empty">PHOTO</div>
          )}
        </div>
        <div className="lightbox-caption">
          <span>{currentItem.label}</span>
          {items.length > 1 ? <strong>{`${wrapIndex(currentIndex, items.length) + 1} / ${items.length}`}</strong> : null}
        </div>
      </div>
    </div>
  );
}

export function VideoEmbed({
  url,
  title,
  poster,
  autoPlay = false,
}: {
  url: string;
  title: string;
  poster?: string | null;
  autoPlay?: boolean;
}) {
  const embedUrl = embedVideoUrl(url);

  if (embedUrl) {
    return (
      <iframe
        src={autoPlay ? addAutoplayParam(embedUrl) : embedUrl}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  }

  return <video src={url} controls playsInline preload="metadata" poster={poster ?? undefined} autoPlay={autoPlay} />;
}

function addAutoplayParam(url: string) {
  const parsedUrl = new URL(url);
  parsedUrl.searchParams.set("autoplay", "1");
  return parsedUrl.toString();
}

function embedVideoUrl(url: string) {
  try {
    const parsedUrl = new URL(url);
    const host = parsedUrl.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return `https://www.youtube.com/embed/${parsedUrl.pathname.replace("/", "")}`;
    }

    if (host.endsWith("youtube.com")) {
      const watchId = parsedUrl.searchParams.get("v");
      if (watchId) return `https://www.youtube.com/embed/${watchId}`;
      const pathParts = parsedUrl.pathname.split("/").filter(Boolean);
      if (["embed", "shorts"].includes(pathParts[0]) && pathParts[1]) {
        return `https://www.youtube.com/embed/${pathParts[1]}`;
      }
    }

    if (host.endsWith("vimeo.com")) {
      const videoId = parsedUrl.pathname.split("/").filter(Boolean).pop();
      if (videoId) return `https://player.vimeo.com/video/${videoId}`;
    }
  } catch {
    return "";
  }

  return "";
}
