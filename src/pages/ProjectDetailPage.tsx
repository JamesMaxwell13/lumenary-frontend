import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ProjectDetail } from "../api";
import { getProject } from "../api";
import { LoadingPage, NotFound } from "../components/ui";
import { Lightbox, PhotoSurface, VideoSurface } from "../components/media";
import { projectMediaItems } from "../lib/utils";

export function ProjectDetailPage({ initialProject }: { initialProject?: ProjectDetail }) {
  const { slug } = useParams();
  const [project, setProject] = useState<ProjectDetail | null>(initialProject?.slug === slug ? initialProject ?? null : null);
  const [isLoading, setIsLoading] = useState(initialProject?.slug !== slug);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!slug) return;
    if (initialProject?.slug === slug) {
      setProject(initialProject);
      setIsLoading(false);
      return;
    }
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
  }, [slug, initialProject]);

  useLayoutEffect(() => {
    if (!project) return;
    let active = true;
    const update = () => {
      if (!active) return;
      const layout = layoutRef.current;
      const media = mediaRef.current;
      const heading = headingRef.current;
      const body = bodyRef.current;
      if (!layout || !media || !heading || !body) return;
      layout.classList.remove("is-expanded");
      if (window.innerWidth <= 1120) return;
      const remaining = media.getBoundingClientRect().height - heading.getBoundingClientRect().height - 20;
      layout.classList.toggle("is-expanded", body.scrollHeight > remaining);
    };
    const observer = new ResizeObserver(update);
    if (mediaRef.current) observer.observe(mediaRef.current);
    if (headingRef.current) observer.observe(headingRef.current);
    window.addEventListener("resize", update);
    document.fonts.ready.then(update);
    update();
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [project]);

  if (isLoading) return <LoadingPage title="Загрузка проекта" />;
  if (!project) return <NotFound />;

  const mediaItems = projectMediaItems(project);

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/projects">Назад к проектам</Link>
      <div className="detail-hero project-detail" ref={layoutRef}>
        <div className="project-heading" ref={headingRef}>
          <span>{project.category.title}</span>
          <h1>{project.title}</h1>
        </div>
        <div className="project-main-media" ref={mediaRef}>
          <VideoSurface
            image={project.cover_image}
            label={project.title}
            size="large"
            showPlay={Boolean(project.video_url)}
            onClick={() => setActiveMediaIndex(0)}
          />
        </div>
        <div className="project-body" ref={bodyRef}>
          {project.description ? <div className="project-description" dangerouslySetInnerHTML={{ __html: project.description }} /> : null}
          {project.facts?.length ? (
            <dl className="meta-list">
              {project.facts.map((fact, index) => (
                <div key={`${fact.label}-${index}`}>
                  <dt>{fact.label}</dt>
                  <dd dangerouslySetInnerHTML={{ __html: fact.value.replace(/\\n/g, "\n") }} />
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
      {project.gallery.length ? (
        <section className="detail-gallery">
          {project.gallery.map((photo, index) => (
            <PhotoSurface
              image={photo.thumbnail ?? photo.image}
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
