import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { ContactsPayload, HomePayload, Project, ProjectCategory, RentalCategory, RentalItem } from "../api";
import { getProjects, mediaUrl } from "../api";
import { PROJECT_PREVIEW_LIMIT } from "../lib/content";
import { mailto, multilineText, phoneHref, socialHref, telegramHref } from "../lib/utils";
import { CategoryPills, ContactLine, EmptyState, SegmentedFilter } from "../components/ui";
import { VideoEmbed } from "../components/media";
import { ProjectGrid, RentalGrid } from "../components/cards";

export function LandingPage({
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

export function Hero({ home, isLoading }: { home: HomePayload; isLoading: boolean }) {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const heroImage = mediaUrl(home.hero.image);
  const heroPoster = heroImage;
  const videoUrl = mediaUrl(home.hero.video_url || null);
  const desktopTitle = multilineText(home.hero.title);
  const mobileTitle = multilineText(home.hero.title_mobile || home.hero.title);

  return (
    <section className="hero" id="about">
      <div className="hero-copy">
        <h1 className="hero-title-desktop">{desktopTitle}</h1>
        <h1 className="hero-title-mobile">{mobileTitle}</h1>
        <p>{home.hero.text}</p>
        <div className="tags tags-desktop">{multilineText(home.hero.tags)}</div>
      </div>
      <div
        className={videoUrl ? `showreel has-video${isVideoOpen ? " is-playing" : ""}` : "showreel is-empty"}
        aria-label="Showreel"
        style={heroPoster ? { backgroundImage: `url(${heroPoster})` } : undefined}
      >
        {videoUrl && isVideoOpen ? (
          <VideoEmbed
            url={videoUrl}
            provider={home.hero.video_provider}
            embedUrl={home.hero.video_embed_url}
            title="Lumenary showreel"
            poster={heroPoster}
            autoPlay
          />
        ) : videoUrl ? (
          <button
            className="showreel-play-button"
            type="button"
            aria-label="Открыть showreel"
            onClick={() => setIsVideoOpen(true)}
          >
            <span className="play" aria-hidden="true" />
          </button>
        ) : (
          <>
            <span className="play" aria-hidden="true" />
            <span>{isLoading ? "LOADING" : "SHOWREEL"}</span>
          </>
        )}
      </div>
      <div className="tags tags-mobile">{multilineText(home.hero.tags)}</div>
    </section>
  );
}

export function Services({ home }: { home: HomePayload }) {
  return (
    <section className="section services" id="services">
      <div className="section-heading">
        <h2>{home.services.title}</h2>
        <p>{home.services.intro}</p>
      </div>
      <div className="service-grid">
        {home.services.items.map((service) => (
          <article className="service-card" key={`${service.title}-${service.sort_order}`}>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Projects({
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
    const controller = new AbortController();
    let isCurrent = true;

    getProjects(selectedCategory, true, controller.signal)
      .then((results) => {
        if (isCurrent) setProjects(results);
      })
      .catch(() => undefined);

    return () => {
      isCurrent = false;
      controller.abort();
    };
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
        <EmptyState title="ПРОЕКТЫ" text="Пока мы на съемках, портфолио скоро добавится..." />
      )}
      <div className="section-more">
        <Link className="text-link" to="/projects">
          Больше проектов
        </Link>
      </div>
    </section>
  );
}

export function RentalPreview({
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
        <EmptyState title="АРЕНДА" text="Позиции аренды скоро появятся." />
      )}
      <div className="section-more">
        <Link className="text-link" to="/rent">
          Больше позиций аренды
        </Link>
      </div>
    </section>
  );
}

export function Contacts({ contacts }: { contacts: ContactsPayload }) {
  return (
    <section className="section contacts" id="contacts">
      <div className="contacts-copy">
        <h2>{contacts.section_title}</h2>
        <p>{contacts.section_intro}</p>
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
