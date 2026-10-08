import { Link } from "react-router-dom";
import instIcon from "../assets/inst.svg";
import phoneIcon from "../assets/phone.svg";
import tgIcon from "../assets/tg.svg";
import ytIcon from "../assets/yt.svg";
import type { ContactsPayload, ProjectCategory, RentalCategory } from "../api";
import { mailto, phoneHref, socialHref, telegramHref } from "../lib/utils";

export function CategoryPills({ categories }: { categories: RentalCategory[] }) {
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

export function SegmentedFilter({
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

export function ContactLine({ label, value, href }: { label: string; value: string; href?: string }) {
  if (!value) return null;
  const content = value.split("\n").map((line) => <span key={line}>{line}</span>);
  return (
    <div className="contact-line">
      <span>{label}</span>
      {href ? <a href={href}>{content}</a> : <strong>{content}</strong>}
    </div>
  );
}

export function ContactStrip({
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

export function DetailContacts({ contacts }: { contacts: ContactsPayload }) {
  return (
    <div className="detail-socials">
      <span>Связаться</span>
      <SocialLinks contacts={contacts} />
    </div>
  );
}

export function SocialLinks({ contacts, includePhone = false }: { contacts: ContactsPayload; includePhone?: boolean }) {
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

export function PageTitle({ eyebrow, title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <section className="page-title">
      {eyebrow ? <span>{eyebrow}</span> : null}
      <h1>{title}</h1>
      <p>{text}</p>
    </section>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export function LoadingState({ label = "Загрузка" }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function LoadingPage({ title }: { title: string }) {
  return (
    <main className="page-shell">
      <EmptyState title={title} text="Загрузка..." />
    </main>
  );
}

export function NotFound() {
  return (
    <main className="page-shell">
      <EmptyState title="404" text="Страница не найдена или еще не опубликована." />
    </main>
  );
}
