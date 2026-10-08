import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { ContactsPayload } from "../api";
import { HOME_SECTION_KEYS, logoMain } from "../lib/content";
import { multilineText } from "../lib/utils";
import type { NavigationItem, NavigationKey } from "../types";
import { SocialLinks } from "./ui";

export function Header({ navItems, activeKey }: { navItems: NavigationItem[]; activeKey: NavigationKey }) {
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
      <nav className={isMenuOpen ? "open" : ""} id="primary-navigation" aria-label="Навигация">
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

export function Footer({ contacts }: { contacts: ContactsPayload }) {
  return (
    <footer className="footer">
      <Link className="footer-logo" to="/" aria-label="Lumenary">
        <img src={logoMain} alt="Lumenary" />
      </Link>
      <p className="footer-legal">
        {multilineText(contacts.footer_legal_text)}
      </p>
      <SocialLinks contacts={contacts} />
    </footer>
  );
}

export function ScrollToHash() {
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

export function useActiveHomeSection() {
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
