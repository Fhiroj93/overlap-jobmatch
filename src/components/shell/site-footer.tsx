import Link from "next/link";
import { contactLinks, site } from "@/config/site";

/** "You" and "Job" share one letter. Crossed on it they are the mark of this site. */
function CrossedWords() {
  return (
    <p className="crossed" aria-hidden>
      <span data-ink="job">J</span>
      <span data-ink="you">Y</span>
      <span data-ink="both">o</span>
      <span data-ink="you">u</span>
      <span data-ink="job">b</span>
    </p>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <CrossedWords />
      <div className="foot-text">
        <p className="lead">Overlap is free and open source. Nothing you paste leaves this browser, unless you connect an AI key of your own.</p>
        <nav aria-label="Contact">
          <ul className="foot-links">
            {contactLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="foot-small">
          <span>Made by {site.author.name}</span>
          <a href={`${site.repo}/blob/main/LICENSE`}>MIT licence</a>
          <a href={`${site.repo}/issues/new/choose`}>Report a problem</a>
          <Link href="/privacy">Privacy</Link>
        </p>
      </div>
    </footer>
  );
}
