"use client";

import { SiteHeader } from "@/components/shell/site-header";
import { site } from "@/config/site";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="alone">
        <h1 className="big">Out of register</h1>
        <p className="lead">Something slipped while we printed this page. Your texts are still in this tab, so try again.</p>
        <button type="button" className="button" onClick={retry}>
          Try again
        </button>
        <a href={`${site.repo}/issues/new/choose`}>Report a problem</a>
      </main>
    </>
  );
}
