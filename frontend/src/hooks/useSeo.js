import { useEffect } from "react";

/*
  SEO for one page: the tab title, <meta name="description">, the canonical
  link, "noindex" and product data (JSON-LD). Search engines that run
  JavaScript (Google) read them. When the page closes, the defaults come back
  (the store name and the description in index.html).
  Link previews (WhatsApp, Facebook) don't run JavaScript: they always use
  the tags in index.html.
*/

// The public address for canonical links (the live site, also on previews)
const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "");

const defaultDescription =
  document.querySelector('meta[name="description"]')?.getAttribute("content") || "";
let defaultTitle = document.title;
// How many pages have their own SEO right now (0 or 1)
let activePages = 0;

// App calls this with the store name: the title of pages without their own SEO
export function setDefaultTitle(title) {
  defaultTitle = title;
  if (activePages === 0) document.title = title;
}

function headTag(selector, create) {
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = create();
    document.head.appendChild(tag);
  }
  return tag;
}

// seo: { title, description, path ("/policies"), noindex, jsonLd }
export function useSeo({ title, description, path, noindex = false, jsonLd }) {
  const json = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    activePages += 1;
    if (title) document.title = title;

    const descriptionTag = headTag('meta[name="description"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("name", "description");
      return tag;
    });
    descriptionTag.setAttribute("content", description || defaultDescription);

    const added = [];
    if (path && !noindex) {
      const link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", SITE_URL + path);
      added.push(link);
    }
    if (noindex) {
      const robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      robots.setAttribute("content", "noindex");
      added.push(robots);
    }
    if (json) {
      const script = document.createElement("script");
      script.setAttribute("type", "application/ld+json");
      script.textContent = json;
      added.push(script);
    }
    added.forEach((tag) => document.head.appendChild(tag));

    return () => {
      activePages -= 1;
      document.title = defaultTitle;
      descriptionTag.setAttribute("content", defaultDescription);
      added.forEach((tag) => tag.remove());
    };
  }, [title, description, path, noindex, json]);
}
