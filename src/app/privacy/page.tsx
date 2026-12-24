import type { Metadata } from "next";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What stays in your browser, what leaves it, and when.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="reading" data-ink="you">
        <h1 className="big">It stays with you</h1>
        <h2 className="mid">What stays in this browser</h2>
        <p>Your résumé, the job adverts and your result. Files are opened and compared by code that runs on your own device. The texts are kept in this tab so that a reload does not lose them, and the browser deletes them when you close the tab. The theme you choose is remembered until you clear your browser data.</p>
        <h2 className="mid">What leaves it, and when</h2>
        <p>Only the AI extras send anything, and only when you connect a key and press a button. Then your résumé, the advert and the result go straight from this browser to the provider you chose: Google, OpenAI, Anthropic or an address you typed. Their privacy rules apply to what they receive.</p>
        <p>Your key goes the same way. It never reaches a server of ours. It is gone when you reload the page, unless you tick “Remember until I close this tab”.</p>
        <h2 className="mid">What we do not do</h2>
        <p>No account, no cookies, no analytics, no adverts. Like every website, our host Vercel sees technical data such as your IP address when it sends you this page.</p>
        <p>
          You can check all of this in the <a href={site.repo}>source code</a>. Questions go to <a href={`mailto:${site.author.email}`}>{site.author.email}</a>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
