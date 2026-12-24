import type { Metadata } from "next";
import Link from "next/link";
import { MiniOverlap } from "@/components/shell/mini-overlap";
import { SiteHeader } from "@/components/shell/site-header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="alone">
        <MiniOverlap fraction={0} radius={100} className="alone-discs" />
        <h1 className="big">0% match</h1>
        <p className="lead">You and this page do not meet. The address may be old, or a letter is wrong.</p>
        <Link href="/" className="button">
          Go to the start
        </Link>
      </main>
    </>
  );
}
