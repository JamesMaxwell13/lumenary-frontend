import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes, useLocation, useParams, useSearchParams } from "react-router-dom";
import logoMain from "../../design/logo-main.svg";
import instIcon from "./assets/inst.svg";
import phoneIcon from "./assets/phone.svg";
import tgIcon from "./assets/tg.svg";
import ytIcon from "./assets/yt.svg";
import {
  ContactsPayload,
  GalleryImage,
  getContacts,
  getHome,
  getProject,
  getProjectCategories,
  getProjects,
  getRentalCategories,
  getRentalItem,
  getRentalItems,
  HomePayload,
  mediaUrl,
  Project,
  ProjectCategory,
  ProjectDetail,
  RentalCategory,
  RentalItem,
  RentalItemDetail,
} from "./api";
import "./styles.css";

const RENTAL_PREVIEW_LIMIT = 6;
const PROJECT_PREVIEW_LIMIT = 6;
const HOME_SECTION_KEYS = ["about", "services", "projects", "rental", "contacts"] as const;

type NavigationKey = (typeof HOME_SECTION_KEYS)[number];
type NavigationItem = {
  key: NavigationKey;
  label: string;
  to: string;
};

const fallbackHome: HomePayload = {
  hero: {
    title: "ПРОДАКШН\nДЛЯ КИНО И\nРЕКЛАМЫ",
    title_mobile: "ПРОДАКШН\nДЛЯ КИНО\nИ РЕКЛАМЫ",
    text: "Снимаем рекламу, клипы, сериалы, документальные и художественные фильмы. Ведём полный цикл проектов, включающий подготовку, съемки и постпродакшн.",
    tags: "кино / клипы / реклама / промо / reels /\nсъёмка / аренда /постпродакшн",
    image: null,
    video_preview: null,
    video_url: "",
  },
  navigation: {
    about: "О НАС",
    services: "УСЛУГИ",
    projects: "ПРОЕКТЫ",
    rental: "АРЕНДА",
    contacts: "КОНТАКТЫ",
  },
  services: {
    title: "УСЛУГИ",
    intro: "Собираем индивидуальную команду под каждый проект. Помогаем воплотить любую вашу идею в жизнь",
    items: [],
  },
  projects: { title: "НАШИ ПРОЕКТЫ" },
  rental: { title: "АРЕНДА", search_label: "ПОИСК" },
};

const fallbackContacts: ContactsPayload = {
  section_title: "КОНТАКТЫ",
  email: "red.queen.by@gmail.com",
  phone: "+37529123456",
  address: "ул. Розы Люксембург 95\nг.Минск",
  telegram: "@Lumenary_By",
  instagram: "@Lumenary_By",
  youtube: "@Lumenary_By",
  form: {
    title: "СВЯЗАТЬСЯ С НАМИ",
    fields: {
      name: { label: "Имя", placeholder: "Как к вам обращаться?" },
      phone: { label: "Телефон", placeholder: "+375-XX-XXXXXX" },
      email: { label: "Email", placeholder: "email@mail.com" },
      message: { label: "Сообщение", placeholder: "Ваш текст" },
    },
  },
};

function App() {
  const location = useLocation();
  const [home, setHome] = useState<HomePayload>(fallbackHome);
  const [contacts, setContacts] = useState<ContactsPayload>(fallbackContacts);
  const [projectCategories, setProjectCategories] = useState<ProjectCategory[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [rentalCategories, setRentalCategories] = useState<RentalCategory[]>([]);
  const [rentalPreviewItems, setRentalPreviewItems] = useState<RentalItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState("");

  useEffect(() => {
    Promise.all([
      getHome(),
      getContacts(),
      getProjectCategories(),
      getProjects(),
      getRentalCategories(),
      getRentalItems(),
    ])
      .then(([homeData, contactsData, categoriesData, projectsData, rentalCategoriesData, rentalItemsData]) => {
        setHome(homeData);
        setContacts(contactsData);
        setProjectCategories(categoriesData);
        setProjects(projectsData);
        setRentalCategories(rentalCategoriesData);
        setRentalPreviewItems(rentalItemsData.slice(0, RENTAL_PREVIEW_LIMIT));
        setApiWarning("");
      })
      .catch(() => {
        setApiWarning("Backend не отвечает. Показываем базовую версию страницы.");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const activeHomeSection = useActiveHomeSection();
  const activeNavigationKey = useMemo<NavigationKey>(() => {
    if (location.pathname.startsWith("/rent")) return "rental";
    if (location.pathname.startsWith("/projects")) return "projects";
    return activeHomeSection;
  }, [activeHomeSection, location.pathname]);

  const navItems = useMemo<NavigationItem[]>(
    () => [
      { key: "about", label: home.navigation.about, to: "/#about" },
      { key: "services", label: home.navigation.services, to: "/#services" },
      { key: "projects", label: home.navigation.projects, to: "/projects" },
      { key: "rental", label: home.navigation.rental, to: "/rent" },
      { key: "contacts", label: home.navigation.contacts, to: "/#contacts" },
    ],
    [home.navigation],
  );

  return (
    <>
      <ScrollToHash />
      <Header navItems={navItems} activeKey={activeNavigationKey} />
      {apiWarning ? <div className="api-warning">{apiWarning}</div> : null}
      <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              home={home}
              contacts={contacts}
              isLoading={isLoading}
              projectCategories={projectCategories}
              projects={projects}
              rentalCategories={rentalCategories}
              rentalItems={rentalPreviewItems}
            />
          }
        />
        <Route
          path="/rent"
          element={
            <RentPage
              title={home.rental.title}
              searchLabel={home.rental.search_label}
              categories={rentalCategories}
              contacts={contacts}
            />
          }
        />
        <Route
          path="/projects"
          element={<ProjectsPage title={home.projects.title} categories={projectCategories} contacts={contacts} />}
        />
        <Route path="/rent/:slug" element={<RentalDetailPage contacts={contacts} />} />
        <Route path="/projects/:slug" element={<ProjectDetailPage contacts={contacts} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer contacts={contacts} />
    </>
  );
}

function LandingPage({
  home,
  contacts,
  isLoading,
  projectCategories,
  projects,
  rentalCategories,
  rentalItems,
}: {
  home: HomePayload;
  contacts: ContactsPayload;
  isLoading: boolean;
  projectCategories: ProjectCategory[];
  projects: Project[];
  rentalCategories: RentalCategory[];
  rentalItems: RentalItem[];
}) {
  return (
    <main>
      <Hero home={home} isLoading={isLoading} />
      <Services home={home} />
      <Projects title={home.projects.title} categories={projectCategories} initialProjects={projects} />
      <RentalPreview title={home.rental.title} categories={rentalCategories} items={rentalItems} />
      <Contacts contacts={contacts} />
    </main>
  );
}

function Header({ navItems, activeKey }: { navItems: NavigationItem[]; activeKey: NavigationKey }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname, location.hash]);

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="Lumenary">
        <img src={logoMain} alt="Lumenary" />
      </Link>
      <button
        className={`menu-toggle${isMenuOpen ? " open" : ""}`}
        type="button"
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
        aria-label="Открыть меню"
        onClick={() => setIsMenuOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>
      <nav className={isMenuOpen ? "open" : ""} id="primary-navigation" aria-label="Основная навигация">
        {navItems.map((item) => (
          <Link
            className={activeKey === item.key ? "active" : ""}
            key={item.key}
            to={item.to}
            onClick={() => {
              if (item.key === "about") window.scrollTo({ top: 0 });
            }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function Hero({ home, isLoading }: { home: HomePayload; isLoading: boolean }) {
  const heroImage = mediaUrl(home.hero.image);
  const heroPoster = mediaUrl(home.hero.video_preview) ?? heroImage;
  const videoUrl = mediaUrl(home.hero.video_url || null);
  const desktopTitle = multilineText(home.hero.title);
  const mobileTitle = multilineText(home.hero.title_mobile || home.hero.title);

  return (
    <section className="hero" id="about">
      <div className="hero-copy">
        <h1 className="hero-title-desktop">{desktopTitle}</h1>
        <h1 className="hero-title-mobile">{mobileTitle}</h1>
        <p>{home.hero.text}</p>
        <div className="tags">{multilineText(home.hero.tags)}</div>
      </div>
      <div
        className={videoUrl ? "showreel has-video" : "showreel is-empty"}
        aria-label="Showreel"
        style={heroPoster ? { backgroundImage: `url(${heroPoster})` } : undefined}
      >
        {videoUrl ? (
          <VideoEmbed url={videoUrl} title="Lumenary showreel" poster={heroPoster} />
        ) : (
          <>
            <span className="play" aria-hidden="true" />
            <span>{isLoading ? "LOADING" : "SHOWREEL"}</span>
          </>
        )}
      </div>
    </section>
  );
}

function Services({ home }: { home: HomePayload }) {
  const services = home.services.items.length ? home.services.items : fallbackServices;

  return (
    <section className="section services" id="services">
      <div className="section-heading">
        <h2>{home.services.title}</h2>
        <p>{home.services.intro}</p>
      </div>
      <div className="service-grid">
        {services.map((service) => (
          <article className="service-card" key={`${service.title}-${service.sort_order}`}>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Projects({
  title,
  categories,
  initialProjects,
}: {
  title: string;
  categories: ProjectCategory[];
  initialProjects: Project[];
}) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  useEffect(() => {
    getProjects(selectedCategory)
      .then(setProjects)
      .catch(() => undefined);
  }, [selectedCategory]);

  return (
    <section className="section projects" id="projects">
      <div className="section-heading compact">
        <h2>
          <Link className="heading-link" to="/projects">
            {title}
          </Link>
        </h2>
        <div className="heading-tools">
          <SegmentedFilter
            allLabel="ВСЕ"
            items={categories}
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        </div>
      </div>
      {projects.length ? (
        <ProjectGrid projects={projects.slice(0, PROJECT_PREVIEW_LIMIT)} />
      ) : (
        <EmptyState title="PROJECT NAME" text="Портфолио появится здесь после публикации проектов в Wagtail." />
      )}
      <div className="section-more">
        <Link className="text-link" to="/projects">
          Больше проектов
        </Link>
      </div>
    </section>
  );
}

function ProjectsPage({
  title,
  categories,
  contacts,
}: {
  title: string;
  categories: ProjectCategory[];
  contacts: ContactsPayload;
}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isContactStripVisible, setIsContactStripVisible] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    getProjects(selectedCategory)
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setIsLoading(false));
  }, [selectedCategory]);

  return (
    <main className="page-shell projects-page">
      <PageTitle title={title} text="Выберите категорию и откройте страницу проекта с видео, кадрами и описанием." />
      {isContactStripVisible ? (
        <ContactStrip
          contacts={contacts}
          title="У вас есть своя идея?"
          text="Поможем сформулировать идею, собрать подходящую команду и довести проект до съемки."
          onClose={() => setIsContactStripVisible(false)}
        />
      ) : null}
      <div className="catalog-toolbar project-toolbar">
        <SegmentedFilter allLabel="ВСЕ" items={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
        <span className="result-count">{isLoading ? "Загрузка" : `${projects.length} проектов`}</span>
      </div>
      {projects.length ? (
        <ProjectGrid projects={projects} />
      ) : (
        <EmptyState title="ПРОЕКТЫ" text="Попробуйте другую категорию или опубликуйте проекты в Wagtail." />
      )}
    </main>
  );
}

function ProjectGrid({ projects }: { projects: Project[] }) {
  return (
    <div className="project-grid">
      {projects.map((project) => (
        <Link className="media-card" key={project.slug} to={`/projects/${project.slug}`}>
          <VideoSurface image={project.video_preview || project.cover_image} label={project.title} />
          <div>
            <span>{project.category.title}</span>
            <h3>{project.title}</h3>
            {project.short_caption ? <p>{project.short_caption}</p> : null}
          </div>
        </Link>
      ))}
    </div>
  );
}

function RentalPreview({
  title,
  categories,
  items,
}: {
  title: string;
  categories: RentalCategory[];
  items: RentalItem[];
}) {
  return (
    <section className="section rental-preview" id="rental">
      <div className="section-heading compact">
        <h2>
          <Link className="heading-link" to="/rent">
            {title}
          </Link>
        </h2>
      </div>
      <CategoryPills categories={categories} />
      {items.length ? (
        <RentalGrid items={items} />
      ) : (
        <EmptyState title="ОБОРУДОВАНИЕ" text="Позиции аренды появятся здесь после публикации в Wagtail." />
      )}
      <div className="section-more">
        <Link className="text-link" to="/rent">
          Больше позиций аренды
        </Link>
      </div>
    </section>
  );
}

function RentPage({
  title,
  searchLabel,
  categories,
  contacts,
}: {
  title: string;
  searchLabel: string;
  categories: RentalCategory[];
  contacts: ContactsPayload;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<RentalItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") ?? "");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isContactStripVisible, setIsContactStripVisible] = useState(true);

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") ?? "");
  }, [searchParams]);

  function selectCategory(category: string) {
    setSelectedCategory(category);
    setSearchParams(category ? { category } : {});
  }

  useEffect(() => {
    setIsLoading(true);
    const timeoutId = window.setTimeout(() => {
      getRentalItems({ category: selectedCategory, search })
        .then(setItems)
        .catch(() => setItems([]))
        .finally(() => setIsLoading(false));
    }, 180);

    return () => window.clearTimeout(timeoutId);
  }, [selectedCategory, search]);

  return (
    <main className="page-shell rent-page">
      <PageTitle title={title} text="Выберите раздел, подраздел или найдите позицию по названию." />
      {isContactStripVisible ? (
        <ContactStrip
          contacts={contacts}
          title="Нужно собрать комплект?"
          text="Напишите нам и мы поможем подобрать комплект оборудования или реквизита для вашего проекта"
          onClose={() => setIsContactStripVisible(false)}
        />
      ) : null}
      <div className="catalog-toolbar">
        <label className="search">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={searchLabel} />
        </label>
        <span className="result-count">{isLoading ? "Загрузка" : `${items.length} позиций`}</span>
      </div>
      <div className="rental-layout">
        <RentalNavigation
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={selectCategory}
        />
        {items.length ? (
          <RentalGrid items={items} />
        ) : (
          <EmptyState title="ОБОРУДОВАНИЕ" text="Попробуйте другой раздел или поисковый запрос." />
        )}
      </div>
    </main>
  );
}

function RentalDetailPage({ contacts }: { contacts: ContactsPayload }) {
  const { slug } = useParams();
  const [item, setItem] = useState<RentalItemDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    getRentalItem(slug)
      .then(setItem)
      .catch(() => setItem(null))
      .finally(() => setIsLoading(false));
  }, [slug]);

  if (isLoading) return <LoadingPage title="Загрузка позиции" />;
  if (!item) return <NotFound />;

  const photos = rentalPhotos(item);

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/rent">
        Назад в аренду
      </Link>
      <div className="detail-hero rental-detail">
        <div className="photo-stack">
          <PhotoSurface image={photos[0]?.image ?? null} label={item.title} size="large" />
          {photos.length > 1 ? (
            <div className="thumb-grid">
              {photos.slice(1, 5).map((photo) => (
                <PhotoSurface image={photo.image} label={photo.caption || item.title} key={`${photo.image}-${photo.sort_order}`} />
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
    </main>
  );
}

function ProjectDetailPage({ contacts }: { contacts: ContactsPayload }) {
  const { slug } = useParams();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    getProject(slug)
      .then(setProject)
      .catch(() => setProject(null))
      .finally(() => setIsLoading(false));
  }, [slug]);

  if (isLoading) return <LoadingPage title="Загрузка проекта" />;
  if (!project) return <NotFound />;

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/projects">
        Назад к проектам
      </Link>
      <div className="detail-hero project-detail">
        <VideoSurface
          image={project.video_preview || project.cover_image}
          label={project.title}
          size="large"
          href={mediaUrl(project.video_url || null) ?? undefined}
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
          {project.gallery.map((photo) => (
            <PhotoSurface image={photo.image} label={photo.caption || project.title} key={`${photo.image}-${photo.sort_order}`} />
          ))}
        </section>
      ) : null}
    </main>
  );
}

function Contacts({ contacts }: { contacts: ContactsPayload }) {
  return (
    <section className="section contacts" id="contacts">
      <div className="contacts-copy">
        <h2>{contacts.section_title}</h2>
        <p>
          Напишите продакшену напрямую. Быстрее всего связаться в Telegram или по телефону, а детали съемки,
          аренды и постпродакшна согласуем в личном разговоре.
        </p>
      </div>
      <div className="contact-panel">
        <div className="contact-lines">
          <ContactLine label="Email" value={contacts.email} href={mailto(contacts)} />
          <ContactLine label="Телефон" value={contacts.phone} href={phoneHref(contacts)} />
          <ContactLine label="Адрес" value={contacts.address} />
          <ContactLine label="Telegram" value={contacts.telegram} href={telegramHref(contacts)} />
          <ContactLine label="Instagram" value={contacts.instagram} href={socialHref(contacts.instagram, "https://instagram.com/")} />
          <ContactLine label="Youtube" value={contacts.youtube} href={socialHref(contacts.youtube, "https://youtube.com/")} />
        </div>
      </div>
    </section>
  );
}

function Footer({ contacts }: { contacts: ContactsPayload }) {
  return (
    <footer className="footer">
      <Link className="footer-logo" to="/" aria-label="Lumenary">
        <img src={logoMain} alt="Lumenary" />
      </Link>
      <SocialLinks contacts={contacts} />
    </footer>
  );
}

function RentalNavigation({
  categories,
  selectedCategory,
  onSelectCategory,
}: {
  categories: RentalCategory[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}) {
  return (
    <aside className="rental-nav">
      <button className={!selectedCategory ? "active" : ""} onClick={() => onSelectCategory("")}>
        Все позиции
      </button>
      {categories.map((category) => (
        <div className="rental-group" key={category.slug}>
          <button
            className={selectedCategory === category.slug ? "active" : ""}
            onClick={() => onSelectCategory(category.slug)}
          >
            {category.title}
          </button>
          {category.children.map((child) => (
            <button
              className={selectedCategory === child.slug ? "active child" : "child"}
              key={child.slug}
              onClick={() => onSelectCategory(child.slug)}
            >
              {child.title}
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}

function RentalGrid({ items }: { items: RentalItem[] }) {
  return (
    <div className="rental-grid">
      {items.map((item) => (
        <Link className="rental-card" key={item.slug} to={`/rent/${item.slug}`}>
          <PhotoSurface image={item.main_image} label={item.title} />
          <div>
            <span>{item.category.title}</span>
            <h3>{item.title}</h3>
            <p>{item.short_description}</p>
            <strong>{formatPrice(item)}</strong>
          </div>
        </Link>
      ))}
    </div>
  );
}

function CategoryPills({ categories }: { categories: RentalCategory[] }) {
  if (!categories.length) return null;

  return (
    <div className="category-pills">
      {categories.map((category) => (
        <Link to={`/rent?category=${category.slug}`} key={category.slug}>
          {category.title}
        </Link>
      ))}
    </div>
  );
}

function SegmentedFilter({
  allLabel,
  items,
  selected,
  onSelect,
}: {
  allLabel: string;
  items: ProjectCategory[];
  selected: string;
  onSelect: (slug: string) => void;
}) {
  return (
    <div className="segments">
      <button className={!selected ? "active" : ""} onClick={() => onSelect("")}>
        {allLabel}
      </button>
      {items.map((item) => (
        <button className={selected === item.slug ? "active" : ""} key={item.slug} onClick={() => onSelect(item.slug)}>
          {item.title}
        </button>
      ))}
    </div>
  );
}

function VideoSurface({
  image,
  label,
  href,
  size,
}: {
  image: string | null;
  label: string;
  href?: string;
  size?: "large";
}) {
  const content = (
    <>
      <span className={size === "large" ? "play" : "play small"} aria-hidden="true" />
      <span>{label}</span>
    </>
  );
  const className = size === "large" ? "media-surface large" : "media-surface";
  const style = mediaUrl(image) ? { backgroundImage: `url(${mediaUrl(image)})` } : undefined;

  if (href) {
    return (
      <a className={className} href={href} style={style}>
        {content}
      </a>
    );
  }

  return (
    <div className={className} style={style}>
      {content}
    </div>
  );
}

function PhotoSurface({
  image,
  label,
  size,
}: {
  image: string | null;
  label: string;
  size?: "large";
}) {
  return (
    <div
      className={size === "large" ? "photo-surface large" : "photo-surface"}
      style={mediaUrl(image) ? { backgroundImage: `url(${mediaUrl(image)})` } : undefined}
    >
      <span>{label}</span>
    </div>
  );
}

function ContactLine({ label, value, href }: { label: string; value: string; href?: string }) {
  if (!value) return null;
  const content = value.split("\n").map((line) => <span key={line}>{line}</span>);
  return (
    <div className="contact-line">
      <span>{label}</span>
      {href ? <a href={href}>{content}</a> : <strong>{content}</strong>}
    </div>
  );
}

function ContactStrip({
  contacts,
  title,
  text,
  onClose,
}: {
  contacts: ContactsPayload;
  title: string;
  text: string;
  onClose?: () => void;
}) {
  return (
    <section className="contact-strip">
      <h2>{title}</h2>
      <p>{text}</p>
      <SocialLinks contacts={contacts} includePhone />
      {onClose ? (
        <button className="contact-strip-close" type="button" aria-label="Закрыть блок" onClick={onClose}>
          <span />
          <span />
        </button>
      ) : null}
    </section>
  );
}

function DetailContacts({ contacts }: { contacts: ContactsPayload }) {
  return (
    <div className="detail-socials">
      <span>Связаться</span>
      <SocialLinks contacts={contacts} />
    </div>
  );
}

function SocialLinks({ contacts, includePhone = false }: { contacts: ContactsPayload; includePhone?: boolean }) {
  const links = [
    { label: "Telegram", icon: tgIcon, href: telegramHref(contacts) },
    { label: "Youtube", icon: ytIcon, href: socialHref(contacts.youtube, "https://youtube.com/") },
    { label: "Instagram", icon: instIcon, href: socialHref(contacts.instagram, "https://instagram.com/") },
    ...(includePhone ? [{ label: "Телефон", icon: phoneIcon, href: phoneHref(contacts) }] : []),
  ].filter((item): item is { label: string; icon: string; href: string } => Boolean(item.href));

  return (
    <div className="social-links" aria-label="Социальные сети">
      {links.map((item) => (
        <a href={item.href} aria-label={item.label} title={item.label} key={item.label}>
          <img src={item.icon} alt="" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

function PageTitle({ eyebrow, title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <section className="page-title">
      {eyebrow ? <span>{eyebrow}</span> : null}
      <h1>{title}</h1>
      <p>{text}</p>
    </section>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

function LoadingPage({ title }: { title: string }) {
  return (
    <main className="page-shell">
      <EmptyState title={title} text="Подтягиваем данные из Wagtail." />
    </main>
  );
}

function NotFound() {
  return (
    <main className="page-shell">
      <EmptyState title="404" text="Страница не найдена или еще не опубликована." />
    </main>
  );
}

function ScrollToHash() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      window.setTimeout(() => {
        if (location.hash === "#top") {
          window.scrollTo({ top: 0 });
          return;
        }
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
      }, 0);
      return;
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  return null;
}

function useActiveHomeSection() {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState<NavigationKey>("about");

  useEffect(() => {
    if (location.pathname !== "/") return;

    let animationFrameId = 0;

    function updateActiveSection() {
      const header = document.querySelector<HTMLElement>(".site-header");
      const headerOffset = header?.offsetHeight ?? 0;
      const markerY = window.scrollY + headerOffset + Math.min(window.innerHeight * 0.28, 180);
      const documentHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      const isAtPageBottom = window.scrollY + window.innerHeight >= documentHeight - 4;
      let nextSection: NavigationKey = "about";

      HOME_SECTION_KEYS.forEach((key) => {
        const element = document.getElementById(key);
        if (!element) return;
        const sectionTop = element.getBoundingClientRect().top + window.scrollY;

        if (sectionTop <= markerY) {
          nextSection = key;
        }
      });

      if (isAtPageBottom) {
        nextSection = "contacts";
      }

      setActiveSection((currentSection) => (currentSection === nextSection ? currentSection : nextSection));

      const nextHash = `#${nextSection}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}${nextHash}`);
      }
    }

    function scheduleActiveSectionUpdate() {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = window.requestAnimationFrame(updateActiveSection);
    }

    scheduleActiveSectionUpdate();
    window.setTimeout(scheduleActiveSectionUpdate, 0);
    window.addEventListener("scroll", scheduleActiveSectionUpdate, { passive: true });
    window.addEventListener("resize", scheduleActiveSectionUpdate);
    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("scroll", scheduleActiveSectionUpdate);
      window.removeEventListener("resize", scheduleActiveSectionUpdate);
    };
  }, [location.pathname]);

  return activeSection;
}

function VideoEmbed({ url, title, poster }: { url: string; title: string; poster?: string | null }) {
  const embedUrl = embedVideoUrl(url);

  if (embedUrl) {
    return (
      <iframe
        src={embedUrl}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  }

  return <video src={url} controls playsInline preload="metadata" poster={poster ?? undefined} />;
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

function rentalPhotos(item: RentalItemDetail): GalleryImage[] {
  const photos: GalleryImage[] = [];
  if (item.main_image) {
    photos.push({ image: item.main_image, caption: item.title, sort_order: -1 });
  }
  item.gallery.forEach((photo) => {
    if (photo.image && !photos.some((existing) => existing.image === photo.image)) {
      photos.push(photo);
    }
  });
  return photos;
}

function formatPrice(item: RentalItem) {
  if (item.price_on_request || !item.price) return "Цена по запросу";
  return `${Number(item.price).toLocaleString("ru-RU")} BYN${item.price_unit ? ` / ${item.price_unit}` : ""}`;
}

function mailto(contacts: ContactsPayload) {
  return contacts.email ? `mailto:${contacts.email}` : undefined;
}

function phoneHref(contacts: ContactsPayload) {
  return contacts.phone ? `tel:${contacts.phone.replace(/[^\d+]/g, "")}` : undefined;
}

function telegramHref(contacts: ContactsPayload) {
  return socialHref(contacts.telegram, "https://t.me/");
}

function socialHref(value: string, base: string) {
  if (!value) return undefined;
  if (value.startsWith("http")) return value;
  return `${base}${value.replace("@", "")}`;
}

function multilineText(value: string) {
  return value.replace(/\\n/g, "\n");
}

const fallbackServices = [
  {
    title: "ПРЕ-ПРОДАКШН",
    text: "Считаем смету, собираем команду, утверждаем график, локации, логистику, технику и расходные материалы.",
    sort_order: 1,
  },
  {
    title: "СЪЁМКА",
    text: "Организуем съёмочный процесс, решаем текущие проблемы и вопросы на площадке.",
    sort_order: 2,
  },
  {
    title: "ПОСТ-ПРОДАКШН",
    text: "Делаем монтаж, цветокоррекцию, звук, графику и финальные версии под нужные платформы.",
    sort_order: 3,
  },
  {
    title: "АРЕНДА",
    text: "Подбираем технику, свет, костюмы и реквизит под задачи съёмки.",
    sort_order: 4,
  },
];

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
