"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  captureLanguageScroll,
  restoreLanguageScroll,
  type LanguageScrollSnapshot,
} from "./languageScroll";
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

  const scrollMemory = useRef<{
    target: string;
    language: Language;
    snapshot: LanguageScrollSnapshot;
  } | null>(null);

  useLayoutEffect(() => {
    const saved = scrollMemory.current;

    if (
      !saved ||
      isPending ||
      pathname !== saved.target ||
      selectedLanguage !== saved.language
    ) {
      return;
    }

    scrollMemory.current = null;

    restoreLanguageScroll(saved.snapshot);

    const frame = window.requestAnimationFrame(() => {
      restoreLanguageScroll(saved.snapshot);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname, isPending, selectedLanguage]);

  if (hidden) {
    return null;
  }

  const selectorLabel =
    selectedLanguage === "es"
      ? "Idioma y pantalla completa"
      : "Language and full screen";

  function selectLanguage(language: Language): void {
    if (language === selectedLanguage || isPending) return;

    let target = pathname;

    if (isPilotHome) {
      target = language === "es" ? "/" : "/en-us";
    } else if (isAwardsPage) {
      target = language === "es"
        ? "/reconocimientos" : "/en-us/reconocimientos";
    } else if (isMusicPage) {
      target = language === "es"
        ? "/musica" : "/en-us/musica";
    } else if (isCommunityPage) {
      target = language === "es"
        ? "/community" : "/en-us/community";
    } else if (isNewsPage) {
      target = language === "es"
        ? "/noticias" : "/en-us/noticias";
    } else if (isCollectionPage) {
      const spanishPath = pathname.startsWith("/en-us/")
        ? pathname.slice(6)
        : pathname;

      target = language === "es"
        ? spanishPath
        : "/en-us" + spanishPath;
    }

    scrollMemory.current = {
      target,
      language,
      snapshot: captureLanguageScroll(),
    };

    const href = target +
      window.location.search +
      window.location.hash;

    startTransition(async () => {
      try {
        const response = await fetch("/api/language", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language }),
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Language save failed");
        }

        startTransition(() => {
          setLanguage(language);

          if (isCommunityPage || isNewsPage) {
            window.history.replaceState(null, "", href);
          } else if (target !== pathname) {
            router.push(href, { scroll: false });
          } else {
            router.refresh();
          }
        });
      } catch (error) {
        scrollMemory.current = null;
        console.error(
          "VANMOTION_LANGUAGE_CHANGE_ERROR", error
        );
      }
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
