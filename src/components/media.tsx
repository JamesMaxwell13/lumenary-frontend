import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../api";
import type { VideoProvider } from "../api";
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isOpen = activeIndex !== null && items.length > 0;

  useEffect(() => {
    if (activeIndex !== null) setCurrentIndex(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setCurrentIndex((index) => wrapIndex(index - 1, items.length));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setCurrentIndex((index) => wrapIndex(index + 1, items.length));
      } else if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) {
          event.preventDefault();
          dialogRef.current?.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const focusIsOutside = !dialogRef.current?.contains(document.activeElement);
        if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || focusIsOutside)) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.body.classList.add("has-lightbox");
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.classList.remove("has-lightbox");
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [isOpen, items.length, onClose]);

  if (!isOpen) return null;

  const currentItem = items[wrapIndex(currentIndex, items.length)];
  const currentSrc = currentItem.src ? mediaUrl(currentItem.src) : null;
  const currentPoster = currentItem.poster ? mediaUrl(currentItem.poster) : null;

  return (
    <div className="lightbox" ref={dialogRef} role="dialog" aria-modal="true" aria-label={currentItem.label} tabIndex={-1}>
      <button className="lightbox-backdrop" type="button" tabIndex={-1} aria-label="Закрыть просмотр" onClick={onClose} />
      <div className="lightbox-panel">
        <button className="lightbox-close" ref={closeButtonRef} type="button" aria-label="Закрыть просмотр" onClick={onClose}>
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
            <VideoEmbed
              key={currentSrc}
              url={currentSrc}
              provider={currentItem.videoProvider ?? "file"}
              embedUrl={currentItem.embedUrl}
              title={currentItem.label}
              poster={currentPoster}
            />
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
  provider,
  embedUrl,
  title,
  poster,
  autoPlay = false,
}: {
  url: string;
  provider: VideoProvider;
  embedUrl?: string | null;
  title: string;
  poster?: string | null;
  autoPlay?: boolean;
}) {
  if ((provider === "youtube" || provider === "vimeo") && embedUrl) {
    return (
      <iframe
        src={autoPlay ? addAutoplayParam(embedUrl) : embedUrl}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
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
