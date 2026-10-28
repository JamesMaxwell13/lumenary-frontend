import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { RentalItemDetail } from "../api";
import { getRentalItem } from "../api";
import type { LightboxItem } from "../types";
import { LoadingPage, NotFound } from "../components/ui";
import { Lightbox, PhotoSurface } from "../components/media";
import { formatPrice, rentalPhotos } from "../lib/utils";

export function RentalDetailPage({ initialItem }: { initialItem?: RentalItemDetail }) {
  const { slug } = useParams();
  const [item, setItem] = useState<RentalItemDetail | null>(initialItem?.slug === slug ? initialItem ?? null : null);
  const [isLoading, setIsLoading] = useState(initialItem?.slug !== slug);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    if (initialItem?.slug === slug) {
      setItem(initialItem);
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    let isCurrent = true;
    setIsLoading(true);
    getRentalItem(slug, controller.signal)
      .then((result) => {
        if (isCurrent) setItem(result);
      })
      .catch(() => {
        if (isCurrent) setItem(null);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [slug, initialItem]);

  if (isLoading) return <LoadingPage title="Загрузка позиции" />;
  if (!item) return <NotFound />;

  const photos = rentalPhotos(item);
  const mediaItems = photos.map<LightboxItem>((photo) => ({
    type: "image",
    src: photo.image,
    label: photo.caption || item.title,
  }));

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/rent">
        Назад в аренду
      </Link>
      <div className="detail-hero rental-detail">
        <div className="photo-stack">
          <PhotoSurface
            image={photos[0]?.thumbnail ?? photos[0]?.image ?? null}
            label={item.title}
            size="large"
            onClick={mediaItems.length ? () => setActiveMediaIndex(0) : undefined}
          />
          {photos.length > 1 ? (
            <div className="thumb-grid">
              {photos.slice(1, 5).map((photo, index) => (
                <PhotoSurface
                  image={photo.thumbnail ?? photo.image}
                  label={photo.caption || item.title}
                  key={`${photo.image}-${photo.sort_order}`}
                  onClick={() => setActiveMediaIndex(index + 1)}
                />
              ))}
            </div>
          ) : null}
        </div>
        <div className="detail-copy">
          <span>{item.category.title}</span>
          <h1>{item.title}</h1>
          <p>{item.description || item.short_description}</p>
          <strong>{formatPrice(item)}</strong>
          {item.facts?.length ? (
            <dl className="meta-list">
              {item.facts.map((fact, index) => (
                <div key={`${fact.label}-${index}`}>
                  <dt>{fact.label}</dt>
                  <dd dangerouslySetInnerHTML={{ __html: fact.value.replace(/\\n/g, "\n") }} />
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
      <Lightbox items={mediaItems} activeIndex={activeMediaIndex} onClose={() => setActiveMediaIndex(null)} />
    </main>
  );
}
