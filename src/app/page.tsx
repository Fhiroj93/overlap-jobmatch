import { CompareTeaser } from "@/components/landing/compare-teaser";
import { Overlap } from "@/components/overlap";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Overlap>
          <CompareTeaser />
        </Overlap>
      </main>
      <SiteFooter />
    </>
  );
}
