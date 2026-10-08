import { Link } from "react-router-dom";
import type { Project, RentalCategory, RentalItem } from "../api";
import { formatPrice } from "../lib/utils";
import { PhotoSurface, VideoSurface } from "./media";

export function ProjectGrid({ projects }: { projects: Project[] }) {
  return (
    <div className="project-grid">
      {projects.map((project) => (
        <Link className="media-card" key={project.slug} to={`/projects/${project.slug}`}>
          <VideoSurface image={project.cover_image} label={project.title} />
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

export function RentalNavigation({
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

export function RentalGrid({ items }: { items: RentalItem[] }) {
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
