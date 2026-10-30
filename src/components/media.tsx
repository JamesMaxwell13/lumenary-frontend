import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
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
  const photoIndexes = items.flatMap((item, index) => item.type === "image" ? [index] : []);

  function swipePhoto(direction: -1 | 1) {
    const position = photoIndexes.indexOf(wrapIndex(currentIndex, items.length));
    if (position < 0 || photoIndexes.length < 2) return;
    setCurrentIndex(photoIndexes[wrapIndex(position + direction, photoIndexes.length)]);
  }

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
            <ZoomableImage key={currentSrc} src={currentSrc} alt={currentItem.label} onSwipe={swipePhoto} />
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

type ImageView = { scale: number; x: number; y: number };

function ZoomableImage({ src, alt, onSwipe }: { src: string; alt: string; onSwipe: (direction: -1 | 1) => void }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const pinch = useRef<{ distance: number; scale: number; x: number; y: number; centerX: number; centerY: number } | null>(null);
  const swipe = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<ImageView>({ scale: 1, x: 0, y: 0 });
  const viewRef = useRef(view);

  function updateView(next: ImageView) {
    const scale = Math.min(4, Math.max(1, next.scale));
    const viewport = viewportRef.current;
    const image = imageRef.current;
    const maxX = viewport && image ? Math.max(0, (image.offsetWidth * scale - viewport.clientWidth) / 2) : 0;
    const maxY = viewport && image ? Math.max(0, (image.offsetHeight * scale - viewport.clientHeight) / 2) : 0;
    const clamped = {
      scale,
      x: scale === 1 ? 0 : Math.min(maxX, Math.max(-maxX, next.x)),
      y: scale === 1 ? 0 : Math.min(maxY, Math.max(-maxY, next.y)),
    };
    viewRef.current = clamped;
    setView(clamped);
  }

  function changeScale(scale: number) {
    updateView({ ...viewRef.current, scale });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!loaded || (event.target instanceof Element && event.target.closest("button"))) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1 && event.pointerType === "touch" && viewRef.current.scale === 1) {
      swipe.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    }
    if (pointers.current.size === 2) {
      swipe.current = null;
      const [first, second] = [...pointers.current.values()];
      pinch.current = {
        distance: Math.hypot(first.x - second.x, first.y - second.y),
        scale: viewRef.current.scale,
        x: viewRef.current.x,
        y: viewRef.current.y,
        centerX: (first.x + second.x) / 2,
        centerY: (first.y + second.y) / 2,
      };
      drag.current = null;
    } else if (viewRef.current.scale > 1) {
      drag.current = { x: viewRef.current.x, y: viewRef.current.y, startX: event.clientX, startY: event.clientY };
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [first, second] = [...pointers.current.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      updateView({
        scale: pinch.current.scale * (distance / Math.max(1, pinch.current.distance)),
        x: pinch.current.x + (first.x + second.x) / 2 - pinch.current.centerX,
        y: pinch.current.y + (first.y + second.y) / 2 - pinch.current.centerY,
      });
    } else if (pointers.current.size === 1 && drag.current) {
      updateView({
        scale: viewRef.current.scale,
        x: drag.current.x + event.clientX - drag.current.startX,
        y: drag.current.y + event.clientY - drag.current.startY,
      });
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = swipe.current;
    if (gesture?.pointerId === event.pointerId && pointers.current.size === 1 && viewRef.current.scale === 1) {
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.3) onSwipe(dx < 0 ? 1 : -1);
    }
    swipe.current = null;
    pointers.current.delete(event.pointerId);
    pinch.current = null;
    drag.current = null;
    if (pointers.current.size === 1 && viewRef.current.scale > 1) {
      const [remaining] = [...pointers.current.values()];
      drag.current = { x: viewRef.current.x, y: viewRef.current.y, startX: remaining.x, startY: remaining.y };
    }
  }

  useEffect(() => {
    if (!loaded) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "+" || event.key === "=") changeScale(viewRef.current.scale + 0.5);
      if (event.key === "-") changeScale(viewRef.current.scale - 0.5);
      if (event.key === "0") updateView({ scale: 1, x: 0, y: 0 });
    }
    const viewport = viewportRef.current;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      changeScale(viewRef.current.scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2));
    }
    window.addEventListener("keydown", onKeyDown);
    viewport?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      viewport?.removeEventListener("wheel", onWheel);
    };
  }, [loaded]);

  return (
    <div
      className="lightbox-image-viewport"
      ref={viewportRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={(event) => { swipe.current = null; onPointerUp(event); }}
      onDoubleClick={(event) => {
        if (!(event.target instanceof Element && event.target.closest("button"))) {
          changeScale(view.scale > 1 ? 1 : 2);
        }
      }}
    >
      {!loaded && !failed ? <span className="lightbox-image-message" role="status">Загрузка фото…</span> : null}
      {failed ? <span className="lightbox-image-message" role="alert">Не удалось загрузить фото.</span> : null}
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        style={{ visibility: loaded ? "visible" : "hidden", transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
      />
      {loaded ? (
        <div className="lightbox-zoom-controls" aria-label="Масштаб фото">
          <button type="button" onClick={() => changeScale(view.scale - 0.5)} disabled={view.scale <= 1} aria-label="Уменьшить фото">−</button>
          <span aria-live="polite">{Math.round(view.scale * 100)}%</span>
          <button type="button" onClick={() => changeScale(view.scale + 0.5)} disabled={view.scale >= 4} aria-label="Увеличить фото">+</button>
          <button type="button" onClick={() => updateView({ scale: 1, x: 0, y: 0 })} disabled={view.scale <= 1} aria-label="Сбросить масштаб">Сброс</button>
        </div>
      ) : null}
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
