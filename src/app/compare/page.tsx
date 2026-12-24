import type { Metadata } from "next";
import { CompareBoard } from "@/components/compare/compare-board";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";

export const metadata: Metadata = {
  title: "Compare up to five jobs",
  description: "Put up to five job adverts next to each other and see which one fits your résumé best, and which skill helps most.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <div className="wine-page">
      <SiteHeader on="wine" />
      <main id="main" className="compare">
        <CompareBoard />
      </main>
      <SiteFooter />
    </div>
  );
}
