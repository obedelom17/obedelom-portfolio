import type { Metadata, Viewport } from "next"
import { Analytics } from "@vercel/analytics/react"
import { Providers } from "@/components/providers"
import "./globals.css"

const siteUrl = "https://obedelom-portfolio.vercel.app"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AGBEBAVI Elom Obed | Ingénieur en informatique",
  description:
    "Portfolio de AGBEBAVI Elom Obed, ingénieur en informatique à Lomé, Togo. Développement logiciel, applications web, bases de données, réseaux et sécurité.",
  keywords: ["ingénieur en informatique", "développeur full-stack", "Togo", "Lomé", "Next.js", "React", "Django", "SYSCOHADA", "portfolio"],
  authors: [{ name: "AGBEBAVI Elom Obed" }],
  appleWebApp: { capable: true, title: "Obed", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "AGBEBAVI Elom Obed | Ingénieur en informatique",
    description: "Ingénieur en informatique à Lomé, Togo. Solutions logicielles de la conception au déploiement.",
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c0b" },
  ],
  colorScheme: "light dark",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}try{if(!sessionStorage.getItem("seen"))document.documentElement.dataset.loader="on"}catch(e){}',
          }}
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "AGBEBAVI Elom Obed",
              url: siteUrl,
              jobTitle: "Ingénieur en informatique",
              alumniOf: "IAI-Togo",
              address: { "@type": "PostalAddress", addressLocality: "Lomé", addressCountry: "TG" },
              sameAs: ["https://github.com/obedelom17"],
            }),
          }}
        />
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
