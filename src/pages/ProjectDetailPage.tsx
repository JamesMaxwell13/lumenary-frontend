import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ContactsPayload, ProjectDetail } from "../api";
import { getProject } from "../api";
import { DetailContacts, LoadingPage, NotFound } from "../components/ui";
import { Lightbox, PhotoSurface, VideoSurface } from "../components/media";
import { projectMediaItems } from "../lib/utils";

export function ProjectDetailPage({ contacts }: { contacts: ContactsPayload }) {
  const { slug } = useParams();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    let isCurrent = true;
    setIsLoading(true);
    getProject(slug, controller.signal)
      .then((result) => {
        if (isCurrent) setProject(result);
      })
      .catch(() => {
        if (isCurrent) setProject(null);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [slug]);

  if (isLoading) return <LoadingPage title="Загрузка проекта" />;
  if (!project) return <NotFound />;

  const mediaItems = projectMediaItems(project);

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/projects">
        Назад к проектам
      </Link>
      <div className="detail-hero project-detail">
        <VideoSurface
          image={project.cover_image}
          label={project.title}
          size="large"
          showPlay={Boolean(project.video_url)}
          onClick={() => setActiveMediaIndex(0)}
        />
        <div className="detail-copy">
          <span>{project.category.title}</span>
          <h1>{project.detail_title || project.title}</h1>
          <p>{project.detail_text || project.description || project.short_caption}</p>
          <dl className="meta-list">
            {project.client ? (
              <div>
                <dt>Клиент</dt>
                <dd>{project.client}</dd>
              </div>
            ) : null}
            {project.production_year ? (
              <div>
                <dt>Год</dt>
                <dd>{project.production_year}</dd>
              </div>
            ) : null}
            {project.role ? (
              <div>
                <dt>Роль</dt>
                <dd>{project.role}</dd>
              </div>
            ) : null}
          </dl>
          <DetailContacts contacts={contacts} />
        </div>
      </div>
      {project.gallery.length ? (
        <section className="detail-gallery">
          {project.gallery.map((photo, index) => (
            <PhotoSurface
              image={photo.image}
              label={photo.caption || project.title}
              key={`${photo.image}-${photo.sort_order}`}
              onClick={() => setActiveMediaIndex(index + 1)}
            />
          ))}
        </section>
      ) : null}
      <Lightbox items={mediaItems} activeIndex={activeMediaIndex} onClose={() => setActiveMediaIndex(null)} />
    </main>
  );
}
