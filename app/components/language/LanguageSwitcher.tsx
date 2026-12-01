"use client";

import { useEffect, useState, useTransition } from "react";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import { changeLanguage } from "@/actions/languageActions";
import type { Language } from "@/app/language";
import { useLanguage } from "./LanguageProvider";

import ImmersiveMode from "@/app/components/layout/ImmersiveMode";
import styles from "./LanguageSwitcher.module.css";

// VANMOTION_COMMUNITY_CLOCK_V08
// Mismo formato y zona horaria que el reloj de portada, sin llamadas externas.
function CommunityMadridClock() {
  const [time, setTime] = useState("--:--");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const update = () => setTime(formatter.format(new Date()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return <span className={styles.communityMadridClock}>MADRID · {time}</span>;
}

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const { language: currentLanguage, setLanguage } =
    useLanguage();
  const [isPending, startTransition] =
    useTransition();

  const hidden =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login-admin");
  const isCommunityPage =
    pathname === "/community" ||
    pathname === "/en-us/community";
  const isEnglishCommunityPage = pathname === "/en-us/community";
  const isClothingPage =
    pathname.startsWith("/ropa");
  const isSpanishPilotHome =
    pathname === "/";
  const isEnglishPilotHome =
    pathname === "/en-us" ||
    pathname === "/en-us/";
  const isAwardsPage =
    pathname === "/reconocimientos" ||
    pathname === "/en-us/reconocimientos";
  const isEnglishAwardsPage =
    pathname === "/en-us/reconocimientos";
  const isMusicPage =
    pathname === "/musica" ||
    pathname === "/en-us/musica";
  const isEnglishMusicPage =
    pathname === "/en-us/musica";
  const isNewsPage =
    pathname === "/noticias" || pathname === "/en-us/noticias";
  const isEnglishNewsPage = pathname === "/en-us/noticias";
  const isSpanishCollectionPage =
    pathname === "/coleccion" ||
    pathname.startsWith("/coleccion/");
  const isEnglishCollectionPage =
    pathname === "/en-us/coleccion" ||
    pathname.startsWith("/en-us/coleccion/");
  const isCollectionPage =
    isSpanishCollectionPage ||
    isEnglishCollectionPage;
  const isPilotHome =
    isSpanishPilotHome ||
    isEnglishPilotHome;
  const selectedLanguage =
    isEnglishPilotHome ||
    isEnglishAwardsPage ||
    isEnglishMusicPage ||
    isEnglishCollectionPage ||
    isEnglishCommunityPage ||
    isEnglishNewsPage
      ? "en"
      : isSpanishPilotHome ||
          isSpanishCollectionPage ||
          (isAwardsPage && !isEnglishAwardsPage) ||
          (isMusicPage && !isEnglishMusicPage) ||
          (isCommunityPage && !isEnglishCommunityPage) ||
          (isNewsPage && !isEnglishNewsPage)
        ? "es"
        : currentLanguage;

  const isAwardsHome =
    isPilotHome ||
    isCommunityPage ||
    pathname.startsWith("/experience");

  if (hidden) {
    return null;
  }

  const selectorLabel =
    selectedLanguage === "es"
      ? "Idioma y pantalla completa"
      : "Language and full screen";

  function selectLanguage(
    language: Language,
  ): void {
    if (
      language === selectedLanguage ||
      isPending
    ) {
      return;
    }

    if (isCommunityPage) {
      // V6: sin router.push ni recarga. Conserva exactamente el panel abierto.
      setLanguage(language);
      window.history.replaceState(
        null,
        "",
        language === "es" ? "/community" : "/en-us/community",
      );
      // Persistencia aislada, sin una Server Action que vuelva a renderizar la página.
      void fetch("/api/community/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
        credentials: "same-origin",
      }).catch((error: unknown) => {
        console.error("VANMOTION_COMMUNITY_LANGUAGE_SAVE_ERROR", error);
      });
      return;
    }

    if (isNewsPage) {
      // Cambio local, equivalente al de Community: no navegar, no saltar al inicio.
      setLanguage(language);
      window.history.replaceState(
        null, "", language === "es" ? "/noticias" : "/en-us/noticias",
      );
      void fetch("/api/news/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
        credentials: "same-origin",
      }).catch((error: unknown) => {
        console.error("VANMOTION_NEWS_LANGUAGE_SAVE_ERROR", error);
      });
      return;
    }

    startTransition(async () => {
      await changeLanguage(language);
      setLanguage(language);

      if (isPilotHome) {
        const scroller = document.querySelector<HTMLElement>(
          "[data-vanmotion-home-scroll]",
        );

        if (scroller) {
          try {
            window.sessionStorage.setItem(
              "vanmotion:home-language-scroll",
              JSON.stringify({
                target: language === "es" ? "/" : "/en-us",
                top: scroller.scrollTop,
                savedAt: Date.now(),
              }),
            );
          } catch {
            // El cambio de idioma funciona aunque no haya almacenamiento.
          }
        }

        router.push(
          language === "es" ? "/" : "/en-us",
          { scroll: false },
        );
        return;
      }

      if (isAwardsPage) {
        router.push(
          language === "es"
            ? "/reconocimientos"
            : "/en-us/reconocimientos",
          { scroll: false },
        );
        return;
      }

      if (isMusicPage) {
        router.push(
          language === "es"
            ? "/musica"
            : "/en-us/musica",
          { scroll: false },
        );
        return;
      }

      if (isCollectionPage) {
        const spanishPath = pathname.replace(
          /^\/en-us(?=\/)/,
          "",
        );
        router.push(
          language === "es"
            ? spanishPath
            : `/en-us${spanishPath}`,
          { scroll: false },
        );
        return;
      }

      router.refresh();
    });
  }

  return (
    <div
      className={`${styles.switcher} ${
        isClothingPage
          ? styles.clothingPage
          : ""
      } ${
        isAwardsHome
          ? styles.awardsHome
          : ""
      } ${isCommunityPage ? styles.communityFlags : ""}`}
      aria-label={selectorLabel}
      role="group"
      aria-busy={isPending}
    >
      <button
        type="button"
        onClick={() => selectLanguage("es")}
        disabled={isPending}
        className={
          selectedLanguage === "es"
            ? styles.active
            : ""
        }
        aria-label="Español"
        aria-pressed={selectedLanguage === "es"}
        title="Español"
      >
        <span aria-hidden="true"><img src="/vanmotion-flags/es.svg" alt="" /></span>
      </button>

      <span aria-hidden="true">/</span>

      <button
        type="button"
        onClick={() => selectLanguage("en")}
        disabled={isPending}
        className={
          selectedLanguage === "en"
            ? styles.active
            : ""
        }
        aria-label="English"
        aria-pressed={selectedLanguage === "en"}
        title="English"
      >
        <span aria-hidden="true"><img src="/vanmotion-flags/gb.svg" alt="" /></span>
      </button>

      <ImmersiveMode language={selectedLanguage} />
      {isCommunityPage && <CommunityMadridClock />}
    </div>
  );
}
