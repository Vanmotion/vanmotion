import AwwwardsRibbon from "@/app/components/awwwards/AwwwardsRibbon";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCurrentLanguage } from "@/app/lib/language";
import styles from "./reconocimientos.module.css";

const siteUrl = "https://www.vanmotion.es";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getCurrentLanguage();

  const title =
    language === "es"
      ? "Premios y reconocimientos de VANMOTION | Automotive Culture"
      : "Awards | VANMOTION Automotive Culture";

  const description =
    language === "es"
      ? "Premios y reconocimientos de VANMOTION en diseño web y experiencia digital: CSS Design Awards, CSS Nectar, CSS Winner, WD Awards, WebsiteAwards.es Top 50 2026 y Web Designer Depot."
      : "Digital recognition for VANMOTION from CSS Design Awards, WD Awards, CSS Nectar, CSS Winner WebsiteAwards.es Top 50 2026 and Web Designer Depot. An automotive culture, music and streetwear project born in Madrid.";

  return {
    title: { absolute: title },
    description,
    keywords: [
      "VANMOTION awards",
      "Web Designer Depot",
      "Awwwards",
      "Awwwards Nominee 2026",
      "CSS Design Awards",
      "Special Kudos",
      "Best UI Design",
      "Best UX Design",
      "Best Innovation",
      "WD Awards",
      "WebsiteAwards.es Top 50 2026",
      "CSS Nectar",
      "CSS Winner",
      "automotive culture",
      "digital experience",
    ],
    alternates: {
      canonical: `${siteUrl}/reconocimientos`,
      languages: {
        "es-ES": `${siteUrl}/reconocimientos`,
        "en-US": `${siteUrl}/en-us/reconocimientos`,
        "x-default": `${siteUrl}/reconocimientos`,
      },
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: "https://www.vanmotion.es/reconocimientos",
      images: [
        {
          url: "/reconocimientos/css-design-awards-2026.png",
          alt:
            language === "es"
              ? "Reconocimientos CSS Design Awards 2026 de VANMOTION"
              : "VANMOTION CSS Design Awards 2026 recognition",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/reconocimientos/css-design-awards-2026.png"],
    },
  };
}

const translations = {
  es: {
    label: "Reconocimientos",
    description:
      "VANMOTION es una experiencia digital nacida en Madrid que une cultura automotriz, música original, streetwear e identidad visual.",
    official: "Ver reconocimiento oficial →",
    certificate: "Ver certificado oficial →",
  },
  en: {
    label: "Awards",
    description:
      "VANMOTION is a digital experience born in Madrid combining automotive culture, original music, streetwear and visual identity.",
    official: "View official recognition →",
    certificate: "View official certificate →",
  },
};

const awards: {
  name: {
    es: string;
    en: string;
  };
  category: {
    es: string;
    en: string;
  };
  description: {
    es: string;
    en: string;
  };
  url: string;
  certificateUrl?: string;
  image: string;
  alt: string;
}[] = [
  {
    name: {
      es: "WD Awards Nominee 2026",
      en: "WD Awards Nominee 2026",
    },
    category: {
      es: "Cultura Automotriz",
      en: "Automotive Culture",
    },
    description: {
      es: "Reconocimiento internacional como proyecto nominado por su experiencia digital, identidad visual y narrativa alrededor de la cultura del automóvil.",
      en: "International recognition as a nominated project for its digital experience, visual identity and automotive culture storytelling.",
    },
    url: "https://www.wdawards.com/web/vanmotion-automotive-culture",
    certificateUrl: "/reconocimientos/wd-awards-nominee-certificate.pdf",
    image: "/reconocimientos/wd-awards.png",
    alt: "WD Awards Nominee 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Nectar — Website of the Day Winner 2026",
      en: "CSS Nectar — Website of the Day Winner 2026",
    },
    category: {
      es: "Website of the Day · Ganadora",
      en: "Website of the Day · Winner",
    },
    description: {
      es: "VANMOTION fue reconocida oficialmente por CSS Nectar como ganadora de Website of the Day el 23 de agosto de 2026.",
      en: "VANMOTION was officially recognized by CSS Nectar as a Website of the Day winner on August 23, 2026.",
    },
    url: "https://cssnectar.com/css-gallery-inspiration/vanmotion-cars-%c2%b7-music-%c2%b7-clothing/",
    certificateUrl: "/referencias/cssnectar/vanmotion-sotd-cert.pdf",
    image: "/reconocimientos/css-nectar.png",
    alt: "CSS Nectar Website of the Day Winner 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Winner — Site of the Day Nomination 2026",
      en: "CSS Winner — Site of the Day Nomination 2026",
    },
    category: {
      es: "Site of the Day · Nomination",
      en: "Site of the Day · Nominee",
    },
    description: {
      es: "VANMOTION fue nominada oficialmente por CSS Winner al Site of the Day Award el 10 de agosto de 2026. Certificado oficial #CSSW19355.",
      en: "VANMOTION was officially nominated by CSS Winner for the Site of the Day Award on August 10, 2026. Official certificate #CSSW19355.",
    },
    url: "https://www.csswinner.com/details/vanmotion-cars-music-clothing/19355",
    certificateUrl: "/reconocimientos/css-winner-site-of-the-day-nominee-2026.pdf",
    image: "/reconocimientos/css-winner.png",
    alt: "CSS Winner Site of the Day Nominee 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Design Awards — Special Kudos 2026",
      en: "CSS Design Awards — Special Kudos 2026",
    },
    category: {
      es: "Special Kudos · Best UI Design · Best UX Design · Best Innovation",
      en: "Special Kudos · Best UI Design · Best UX Design · Best Innovation",
    },
    description: {
      es: "VANMOTION recibió Special Kudos de CSS Design Awards el 3 de septiembre de 2026, junto con los Public Awards de Best UI Design, Best UX Design y Best Innovation.",
      en: "VANMOTION received Special Kudos from CSS Design Awards on September 3, 2026, together with the Best UI Design, Best UX Design and Best Innovation Public Awards.",
    },
    url: "https://www.cssdesignawards.com/sites/vanmotion/50065/",
    certificateUrl: "/reconocimientos/CSSDA-Special-Kudos-VANMOTION-2026.pdf",
    image: "/reconocimientos/css-design-awards-2026.png",
    alt: "CSS Design Awards Special Kudos 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Design Awards — Best UI Design 2026",
      en: "CSS Design Awards — Best UI Design 2026",
    },
    category: {
      es: "Best UI Design · Ganadora",
      en: "Best UI Design · Winner",
    },
    description: {
      es: "VANMOTION recibió el premio Best UI Design de CSS Design Awards el 3 de septiembre de 2026.",
      en: "VANMOTION received the CSS Design Awards Best UI Design award on September 3, 2026.",
    },
    url: "https://www.cssdesignawards.com/sites/vanmotion/50065/",
    certificateUrl: "/reconocimientos/cssda-ui-VANMOTION.pdf",
    image: "/reconocimientos/cssda-best-ui-purple.svg",
    alt: "CSS Design Awards Best UI Design 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Design Awards — Best UX Design 2026",
      en: "CSS Design Awards — Best UX Design 2026",
    },
    category: {
      es: "Best UX Design · Ganadora",
      en: "Best UX Design · Winner",
    },
    description: {
      es: "VANMOTION recibió el premio Best UX Design de CSS Design Awards el 3 de septiembre de 2026.",
      en: "VANMOTION received the CSS Design Awards Best UX Design award on September 3, 2026.",
    },
    url: "https://www.cssdesignawards.com/sites/vanmotion/50065/",
    certificateUrl: "/reconocimientos/cssda-ux-VANMOTION.pdf",
    image: "/reconocimientos/cssda-best-ux-orange.svg",
    alt: "CSS Design Awards Best UX Design 2026 VANMOTION",
  },
  {
    name: {
      es: "CSS Design Awards — Best Innovation 2026",
      en: "CSS Design Awards — Best Innovation 2026",
    },
    category: {
      es: "Best Innovation · Ganadora",
      en: "Best Innovation · Winner",
    },
    description: {
      es: "VANMOTION recibió el premio Best Innovation de CSS Design Awards el 3 de septiembre de 2026.",
      en: "VANMOTION received the CSS Design Awards Best Innovation award on September 3, 2026.",
    },
    url: "https://www.cssdesignawards.com/sites/vanmotion/50065/",
    certificateUrl: "/reconocimientos/cssda-inn-VANMOTION.pdf",
    image: "/reconocimientos/cssda-best-inn-green.svg",
    alt: "CSS Design Awards Best Innovation 2026 VANMOTION",
  },
  {
    name: {
      es: "WebsiteAwards.es — Top 50 · 2026",
      en: "WebsiteAwards.es — Top 50 · 2026",
    },
    category: {
      es: "E-commerce · Puesto 33 de 56",
      en: "E-commerce · Rank 33 of 56",
    },
    description: {
      es: "VANMOTION obtuvo la distinción Top 50 Mejor Web 2026 de WebsiteAwards.es el 15 de diciembre de 2026, alcanzando el puesto 33 entre 56 candidaturas. Diploma oficial WA26-T50-0033.",
      en: "VANMOTION received the WebsiteAwards.es Top 50 Best Website 2026 recognition on December 15, 2026, ranking 33rd among 56 candidates. Official diploma WA26-T50-0033.",
    },
    url: "https://www.websiteawards.es/sitios/96e548ac-3e0b-4595-954e-6eb856453a16",
    certificateUrl: "/reconocimientos/websiteawards-top-50-2026.pdf",
    image: "/reconocimientos/websiteawards-top-50-2026-diploma-hd.png",
    alt: "WebsiteAwards.es Top 50 Mejor Web 2026 VANMOTION",
  },
];

export async function ReconocimientosContent({
  englishRoute = false,
}: {
  englishRoute?: boolean;
} = {}) {
  const language = englishRoute
    ? "en"
    : await getCurrentLanguage();
  const content = translations[language];
  const pageUrl = englishRoute
    ? `${siteUrl}/en-us/reconocimientos`
    : `${siteUrl}/reconocimientos`;

  const certificates = [
    awards[3], // CSSDA Special Kudos
    awards[4], // CSSDA Best UI
    awards[5], // CSSDA Best UX
    awards[6], // CSSDA Best Innovation
    awards[1], // CSS Nectar Winner
    awards[0], // WD Awards Nominee
    awards[2], // CSS Winner Nominee
  ].filter(
    (award): award is (typeof awards)[number] & {
      certificateUrl: string;
    } => Boolean(award.certificateUrl),
  );

  const websiteAwards = awards.find((award) =>
    award.url.includes("websiteawards.es/sitios/"),
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: "VANMOTION — Automotive Culture",
    url: pageUrl,
    inLanguage:
      language === "es"
        ? "es-ES"
        : englishRoute
          ? "en-US"
          : "en-GB",
    about: [
      "Automotive culture",
      "Digital experience",
      "Brand identity",
      "Visual storytelling",
    ],
    award: [...awards.map((award) => award.name[language]), "Awwwards Nominee 2026"],
    image: awards.map(
      (award) => `https://www.vanmotion.es${award.image}`,
    ),
    sameAs: ["https://webdesignerdepot.com/showcase/vanmotion/", ...awards.map((award) => award.url), "https://www.awwwards.com/sites/vanmotion"],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />

      <main className={styles.page}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{content.label}</p>

            <h1>
              VANMOTION
              <span>Recognition Archive · Awwwards Nominee 2026</span>
            </h1>
          </div>

          <p className={styles.counter}>
            2026 · {String(certificates.length + 2 + (websiteAwards ? 1 : 0)).padStart(2, "0")}
          </p>
        </header>

        <section
          className={styles.wall}
          aria-label={content.label}
        >
          {certificates.map((award, index) => (
            <a
              key={award.name[language]}
              href={award.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${award.name[language]} — ${content.official}`}
              className={`${styles.certificate} ${styles.awardLink} ${
                index === 0 ? styles.featured : ""
              }`}
            >
              <div className={styles.document}>
                <Image
                  src={award.certificateUrl.replace(/\.pdf$/i, ".png")}
                  alt={award.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  priority={index < 4}
                  className={styles.certificatePreview}
                />
              </div>

              <footer className={styles.certificateMeta}>
                <span>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div>
                  <strong>{award.name[language]}</strong>
                  <small>{award.category[language]}</small>
                </div>
                <span className={styles.officialArrow} aria-hidden="true">↗</span>


              </footer>
            </a>
          ))}

          <a
            href="https://www.awwwards.com/sites/vanmotion"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Awwwards — Nominee 2026 — ${content.official}`}
            className={`${styles.certificate} ${styles.awwwardsCertificate} ${styles.awardLink}`}
          >
            <div className={styles.document}>
              <AwwwardsRibbon />
            </div>

            <footer className={styles.certificateMeta}>
              <span>08</span>
              <div>
                <strong>Awwwards — Nominee 2026</strong>
                <small>{language === "es" ? "NOMINACIÓN · 17 SEPTIEMBRE 2026" : "NOMINEE · 17 SEPTEMBER 2026"}</small>
              </div>
              <span className={styles.officialArrow} aria-hidden="true">↗</span>
            </footer>
          </a>

          {websiteAwards && (
            <a
              href={websiteAwards.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${websiteAwards.name[language]} — ${content.official}`}
              className={`${styles.certificate} ${styles.websiteAwardsCertificate} ${styles.awardLink}`}
            >
              <div className={styles.document}>
                <Image
                  src={websiteAwards.image}
                  alt={websiteAwards.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, 20vw"
                  className={styles.certificatePreview}
                />
              </div>
              <footer className={styles.certificateMeta}>
                <span>{String(certificates.length + 2).padStart(2, "0")}</span>
                <div>
                  <strong>{websiteAwards.name[language]}</strong>
                  <small>{websiteAwards.category[language]}</small>
                </div>
                <span className={styles.officialArrow} aria-hidden="true">↗</span>
              </footer>
            </a>
          )}

          <a
            href="https://webdesignerdepot.com/showcase/vanmotion/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Web Designer Depot — ${language === "es" ? "Reconocimiento editorial" : "Editorial recognition"} — ${content.official}`}
            className={`${styles.certificate} ${styles.awardLink} ${styles.editorialCertificate}`}
          >
            <div className={styles.editorialDocument}>
              <div className={styles.editorialIdentity}>
                <Image
                  src="/reconocimientos/web-designer-depot.svg"
                  alt=""
                  width={44}
                  height={44}
                  unoptimized
                  className={styles.editorialLogo}
                />
                <span>Web Designer Depot</span>
              </div>

              <span className={styles.editorialDistinction}>
                FEATURED SHOWCASE
              </span>

              <div className={styles.editorialCover}>
                <Image
                  src="/reconocimientos/web-designer-depot-showcase.webp"
                  alt={language === "es"
                    ? "Portada de VANMOTION publicada en Web Designer Depot"
                    : "VANMOTION homepage featured by Web Designer Depot"}
                  width={1600}
                  height={1000}
                  sizes="(max-width: 640px) 90vw, 18vw"
                  className={styles.editorialImage}
                />
              </div>

              <span className={styles.editorialCategory}>
                PHOTO &amp; VIDEO
              </span>

              <time dateTime="2026-09-03" className={styles.editorialDate}>
                {language === "es" ? "03 SEPTIEMBRE 2026" : "03 SEPTEMBER 2026"}
              </time>
            </div>
            <footer className={styles.certificateMeta}>
              <span>{String(certificates.length + 2 + (websiteAwards ? 1 : 0)).padStart(2, "0")}</span>
              <div>
                <strong>Web Designer Depot</strong>
                <small>{language === "es" ? "Reconocimiento editorial internacional" : "International editorial recognition"}</small>
              </div>
              <span className={styles.officialArrow} aria-hidden="true">↗</span>
            </footer>
          </a>
        </section>

        <footer className={styles.footer}>
          <Link
            href={language === "es" ? "/" : "/en-us"}
            style={{
              color: "inherit",
              textDecoration: "none",
            }}
          >
            VANMOTION
          </Link>
          
        </footer>
      </main>
    </>
  );
}

export default async function ReconocimientosPage() {
  return <ReconocimientosContent />;
}
