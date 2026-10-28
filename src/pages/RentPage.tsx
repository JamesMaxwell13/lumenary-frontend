import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { ContactsPayload, HomePayload, RentalCategory, RentalItem } from "../api";
import { getRentalItems } from "../api";
import { RentalGrid, RentalNavigation } from "../components/cards";
import { ContactStrip, EmptyState, LoadingState, PageTitle } from "../components/ui";

export function RentPage({
  copy,
  categories,
  contacts,
  initialItems,
}: {
  copy: HomePayload["rental"];
  categories: RentalCategory[];
  contacts: ContactsPayload;
  initialItems?: RentalItem[];
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<RentalItem[]>(initialItems ?? []);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") ?? "");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(!initialItems);
  const [isContactStripVisible, setIsContactStripVisible] = useState(true);
  const isFirstFetch = useRef(true);

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") ?? "");
  }, [searchParams]);

  function selectCategory(category: string) {
    setSelectedCategory(category);
    setSearchParams(category ? { category } : {});
  }

  useEffect(() => {
    if (isFirstFetch.current) {
      isFirstFetch.current = false;
      if (initialItems) return;
    }
    setIsLoading(true);
    const controller = new AbortController();
    let isCurrent = true;
    const timeoutId = window.setTimeout(() => {
      getRentalItems({ category: selectedCategory, search }, controller.signal)
        .then((results) => {
          if (isCurrent) setItems(results);
        })
        .catch(() => {
          if (isCurrent) setItems([]);
        })
        .finally(() => {
          if (isCurrent) setIsLoading(false);
        });
    }, 180);

    return () => {
      isCurrent = false;
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [selectedCategory, search]);

  return (
    <main className="page-shell rent-page">
      <PageTitle title={copy.title} text={copy.page_intro} />
      {isContactStripVisible ? (
        <ContactStrip
          contacts={contacts}
          title={copy.cta_title}
          text={copy.cta_text}
          onClose={() => setIsContactStripVisible(false)}
        />
      ) : null}
      <div className="catalog-toolbar">
        <label className="search">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.search_label} />
        </label>
        <span className="result-count">{isLoading ? "Загрузка" : `${items.length} позиций`}</span>
      </div>
      <div className="rental-layout">
        <RentalNavigation
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={selectCategory}
        />
        {isLoading ? (
          <LoadingState />
        ) : items.length ? (
          <RentalGrid items={items} />
        ) : (
          <EmptyState title="АРЕНДА" text="Попробуйте другой раздел или поисковый запрос." />
        )}
      </div>
    </main>
  );
}
