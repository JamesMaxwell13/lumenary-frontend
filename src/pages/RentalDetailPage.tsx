import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ContactsPayload, RentalItemDetail } from "../api";
import { getRentalItem } from "../api";
import type { LightboxItem } from "../types";
import { DetailContacts, LoadingPage, NotFound } from "../components/ui";
import { Lightbox, PhotoSurface } from "../components/media";
import { formatPrice, rentalPhotos } from "../lib/utils";

export function RentalDetailPage({ contacts }: { contacts: ContactsPayload }) {
  const { slug } = useParams();
  const [item, setItem] = useState<RentalItemDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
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
  }, [slug]);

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
            image={photos[0]?.image ?? null}
            label={item.title}
            size="large"
            onClick={mediaItems.length ? () => setActiveMediaIndex(0) : undefined}
          />
          {photos.length > 1 ? (
            <div className="thumb-grid">
              {photos.slice(1, 5).map((photo, index) => (
                <PhotoSurface
                  image={photo.image}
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
          <p>{item.detail_description || item.description || item.short_description}</p>
          <strong>{formatPrice(item)}</strong>
          <dl className="meta-list">
            <div>
              <dt>Наличие</dt>
              <dd>{item.status === "available" ? "Доступно" : "Уточнить"}</dd>
            </div>
            {item.attributes.map((attribute) => (
              <div key={attribute.slug}>
                <dt>{attribute.name}</dt>
                <dd>
                  {String(attribute.value)}
                  {attribute.unit ? ` ${attribute.unit}` : ""}
                </dd>
              </div>
            ))}
          </dl>
          <DetailContacts contacts={contacts} />
        </div>
      </div>
      <Lightbox items={mediaItems} activeIndex={activeMediaIndex} onClose={() => setActiveMediaIndex(null)} />
    </main>
  );
}
