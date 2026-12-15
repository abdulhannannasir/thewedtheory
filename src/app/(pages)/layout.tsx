import { SiteFooter } from "@/components/sites/twt/site-footer";

/** Shared frame of the inner pages: the page itself, then the footer. The front page sets up its own main and footer. */
export default function PagesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <SiteFooter />
    </>
  );
}
