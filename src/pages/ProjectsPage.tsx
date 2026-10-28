import { useEffect, useState } from "react";
import type { ContactsPayload, HomePayload, Project, ProjectCategory } from "../api";
import { getProjects } from "../api";
import { ContactStrip, EmptyState, LoadingState, PageTitle, SegmentedFilter } from "../components/ui";
import { ProjectGrid } from "../components/cards";

export function ProjectsPage({
  copy,
  categories,
  initialProjects,
  contacts,
  initialLoadComplete = false,
}: {
  copy: HomePayload["projects"];
  categories: ProjectCategory[];
  initialProjects: Project[];
  contacts: ContactsPayload;
  initialLoadComplete?: boolean;
}) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(!initialLoadComplete);
  const [isContactStripVisible, setIsContactStripVisible] = useState(true);

  useEffect(() => {
    if (!selectedCategory) {
      setProjects(initialProjects);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let isCurrent = true;
    setIsLoading(true);
    getProjects(selectedCategory, false, controller.signal)
      .then((results) => {
        if (isCurrent) setProjects(results);
      })
      .catch(() => {
        if (isCurrent) setProjects([]);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [initialProjects, selectedCategory]);

  return (
    <main className="page-shell projects-page">
      <PageTitle title={copy.title} text={copy.page_intro} />
      {isContactStripVisible ? (
        <ContactStrip
          contacts={contacts}
          title={copy.cta_title}
          text={copy.cta_text}
          onClose={() => setIsContactStripVisible(false)}
        />
      ) : null}
      <div className="catalog-toolbar project-toolbar">
        <SegmentedFilter allLabel="ВСЕ" items={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
        <span className="result-count">{isLoading ? "Загрузка" : `${projects.length} проектов`}</span>
      </div>
      {isLoading ? (
        <LoadingState />
      ) : projects.length ? (
        <ProjectGrid projects={projects} />
      ) : (
        <EmptyState title="ПРОЕКТЫ" text="Пока мы на съемках, портфолио скоро добавится..." />
      )}
    </main>
  );
}
