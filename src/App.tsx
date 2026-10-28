import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { getContacts, getHome, getProjectCategories, getProjects, getRentalCategories, getRentalItems } from "./api";
import type { BootstrapData, ContactsPayload, HomePayload, Project, ProjectCategory, RentalCategory, RentalItem } from "./api";
import { Header, Footer, ScrollToHash, useActiveHomeSection } from "./components/layout";
import { EmptyState, LoadingPage, NotFound } from "./components/ui";
import { RENTAL_PREVIEW_LIMIT } from "./lib/content";
import type { NavigationItem, NavigationKey } from "./types";
import { LandingPage } from "./pages/HomePage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { RentPage } from "./pages/RentPage";
import { RentalDetailPage } from "./pages/RentalDetailPage";

export default function App({ initialData }: { initialData?: BootstrapData }) {
  const location = useLocation();
  const [home, setHome] = useState<HomePayload | null>(initialData?.home ?? null);
  const [contacts, setContacts] = useState<ContactsPayload | null>(initialData?.contacts ?? null);
  const [projectCategories, setProjectCategories] = useState<ProjectCategory[]>(initialData?.projectCategories ?? []);
  const [projects, setProjects] = useState<Project[]>(initialData?.projects ?? []);
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>(initialData?.featuredProjects ?? []);
  const [rentalCategories, setRentalCategories] = useState<RentalCategory[]>(initialData?.rentalCategories ?? []);
  const [rentalPreviewItems, setRentalPreviewItems] = useState<RentalItem[]>(initialData?.rentalPreviewItems ?? []);
  const [isLoading, setIsLoading] = useState(!initialData);
  const [apiWarning, setApiWarning] = useState("");

  useEffect(() => {
    if (initialData) return;
    Promise.all([
      getHome(),
      getContacts(),
      getProjectCategories(),
      getProjects(),
      getProjects(undefined, true),
      getRentalCategories(),
      getRentalItems(),
    ])
      .then(([homeData, contactsData, categoriesData, projectsData, featuredProjectsData, rentalCategoriesData, rentalItemsData]) => {
        setHome(homeData);
        setContacts(contactsData);
        setProjectCategories(categoriesData);
        setProjects(projectsData);
        setFeaturedProjects(featuredProjectsData);
        setRentalCategories(rentalCategoriesData);
        setRentalPreviewItems(rentalItemsData.slice(0, RENTAL_PREVIEW_LIMIT));
        setApiWarning("");
      })
      .catch(() => {
        setApiWarning("УПС! Что-то пошло не так.. Мы скоро починим...");
      })
      .finally(() => setIsLoading(false));
  }, [initialData]);

  const activeHomeSection = useActiveHomeSection();
  const activeNavigationKey = useMemo<NavigationKey>(() => {
    if (location.pathname.startsWith("/rent")) return "rental";
    if (location.pathname.startsWith("/projects")) return "projects";
    return activeHomeSection;
  }, [activeHomeSection, location.pathname]);

  const navItems = useMemo<NavigationItem[]>(
    () => {
      const items: NavigationItem[] = [
        { key: "about", label: home?.navigation.about ?? "", to: "/#about" },
        { key: "services", label: home?.navigation.services ?? "", to: "/#services" },
        { key: "projects", label: home?.navigation.projects ?? "", to: "/projects" },
        { key: "rental", label: home?.navigation.rental ?? "", to: "/rent" },
        { key: "contacts", label: home?.navigation.contacts ?? "", to: "/#contacts" },
      ];
      return items.filter((item) => item.label);
    },
    [home],
  );

  const pageContent = (render: () => ReactNode) => {
    if (isLoading) return <LoadingPage title="Загрузка" />;
    if (!home || !contacts) {
      return <main className="page-shell"><EmptyState title="Контент недоступен" text="Обновите страницу немного позже." /></main>;
    }
    return render();
  };

  return (
    <>
      <ScrollToHash />
      <Header navItems={navItems} activeKey={activeNavigationKey} />
      {apiWarning ? <div className="api-warning">{apiWarning}</div> : null}
      <Routes>
        <Route
          path="/"
          element={
            pageContent(() => <LandingPage
              home={home!}
              contacts={contacts!}
              isLoading={isLoading}
              projectCategories={projectCategories}
              projects={featuredProjects}
              rentalCategories={rentalCategories}
              rentalItems={rentalPreviewItems}
            />)
          }
        />
        <Route
          path="/rent"
          element={
            pageContent(() => <RentPage
              copy={home!.rental}
              categories={rentalCategories}
              contacts={contacts!}
              initialItems={initialData?.rentalCatalogItems}
            />)
          }
        />
        <Route
          path="/projects"
          element={
            pageContent(() => <ProjectsPage
              copy={home!.projects}
              categories={projectCategories}
              initialProjects={projects}
              contacts={contacts!}
              initialLoadComplete={Boolean(initialData)}
            />)
          }
        />
        <Route path="/rent/:slug" element={initialData?.notFoundPath === location.pathname ? <NotFound /> : pageContent(() => <RentalDetailPage initialItem={initialData?.rentalDetail} />)} />
        <Route path="/projects/:slug" element={initialData?.notFoundPath === location.pathname ? <NotFound /> : pageContent(() => <ProjectDetailPage initialProject={initialData?.projectDetail} />)} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {contacts ? <Footer contacts={contacts} /> : null}
    </>
  );
}
