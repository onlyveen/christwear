import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { instagramLink, site, whatsappLink } from "@/config/site";
import { InstagramIcon, MailIcon, WhatsAppIcon } from "./Icons";
import { FOOTER_LINKS, NAV } from "./nav";
import { BagButton, MenuButton } from "./ShellClient";

export function Shell({ children }: { children: ReactNode }) {
  const ig = instagramLink();
  const wa = whatsappLink("Hi! I have a question about an order.");
  const groupWa = whatsappLink(`Hi! I'd like to place a group order (${site.groupOrderMin}+ tees).`);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[44px_minmax(0,1fr)] lg:grid-rows-[80px_minmax(0,1fr)]">
      <header className="sticky top-0 z-30 grid grid-cols-[44px_minmax(0,1fr)_auto] items-center border-b border-line bg-page lg:col-span-2">
        <div className="h-20 border-r border-line">
          <MenuButton />
        </div>
        <div className="flex min-w-0 items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr] pl-4 pr-4 lg:pl-10 lg:pr-8">
          <Link href="/" className="flex shrink-0 items-center justify-self-start" aria-label={`${site.name} home`}>
            <Image
              src="/brand/logo.svg"
              alt={site.name}
              width={309}
              height={242}
              priority
              unoptimized
              className="h-[66px] w-auto"
            />
          </Link>
          <p className="label whitespace-nowrap text-accent">Coming soon</p>
          <nav className="hidden items-center gap-8 justify-self-end md:flex" aria-label="Utility">
            <Link href="/size-guide" className="label text-muted hover:text-ink">
              Size guide
            </Link>
            {groupWa && (
              <a href={groupWa} className="label text-muted hover:text-ink" target="_blank" rel="noopener noreferrer">
                Group orders ↗
              </a>
            )}
          </nav>
        </div>
        <BagButton />
      </header>

      <aside
        className="sticky top-20 hidden h-[calc(100vh-5rem)] flex-col justify-between border-r border-line lg:flex"
        aria-label="Site"
      >
        <nav className="flex flex-col-reverse items-center gap-8 pb-8 pt-10" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="vertical label text-muted hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-5 bg-accent py-6 text-white">
          {ig && (
            <a href={ig} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <InstagramIcon className="h-4 w-4" />
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          )}
          {site.supportEmail && (
            <a href={`mailto:${site.supportEmail}`} aria-label="Email">
              <MailIcon className="h-4 w-4" />
            </a>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
        <footer className="border-t border-line px-5 py-8 lg:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <Image src="/brand/logo.svg" alt={site.name} width={309} height={242} unoptimized className="h-16 w-auto" />
              <p className="mt-3 text-muted">
                {site.tagline}. {site.signOff}
              </p>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Policies">
              {FOOTER_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="label text-muted hover:text-ink">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="mt-6 flex gap-5 lg:hidden">
            {ig && (
              <a href={ig} className="label" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            )}
            {wa && (
              <a href={wa} className="label" target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

/** Row under the top bar: Back · title · right slot (matches the reference). */
export function SubHeader({ back, title, right }: { back?: { href: string; label?: string }; title: string; right?: ReactNode }) {
  return (
    <div className="grid h-12 grid-cols-[1fr_auto_1fr] items-center border-b border-line px-5 lg:px-10">
      <div>
        {back && (
          <Link href={back.href} className="inline-flex items-center gap-2 text-[12px] text-muted hover:text-ink">
            <span aria-hidden="true">←</span> {back.label ?? "Back"}
          </Link>
        )}
      </div>
      <h1 className="text-center text-[13px] font-semibold">{title}</h1>
      <div className="flex justify-end text-[12px] text-muted">{right}</div>
    </div>
  );
}
