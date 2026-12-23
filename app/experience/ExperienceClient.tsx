"use client";

import type { Language } from "@/app/language";
import type { ReactNode } from "react";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./experience.module.css";
import MobileHeroPan from "@/app/components/MobileHeroPan";
import {
  getMadridSeason,
  getSeasonOverride,
  seasonalSceneImage,
  type Season,
} from "@/app/lib/madrid-seasons";

import {
  fetchMadridWeather,
  getMadridPeriod,
  getWeatherOverride,
  fallbackWeather,
  type ClimateSection,
  type WeatherState,
  type Period,
} from "@/app/lib/madrid-weather";


export default function ExperienceClient({
  language,
  initialPeriod,
  initialWeather,
  vehicleSelection,
}: {
  language: Language;
  initialPeriod: Period;
  initialWeather: WeatherState;
  vehicleSelection?: ReactNode;
}) {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const scroller = document.querySelector<HTMLElement>(
      "[data-vanmotion-home-scroll]",
    );

    if (!scroller) return;

    let saved: {
      target?: string;
      top?: number;
      savedAt?: number;
    };

    try {
      const raw = window.sessionStorage.getItem(
        "vanmotion:home-language-scroll",
      );

      if (!raw) return;

      window.sessionStorage.removeItem(
        "vanmotion:home-language-scroll",
      );

      saved = JSON.parse(raw);
    } catch {
      return;
    }

    if (
      saved.target !== pathname ||
      typeof saved.top !== "number" ||
      !Number.isFinite(saved.top) ||
      typeof saved.savedAt !== "number" ||
      Date.now() - saved.savedAt > 30000
    ) {
      return;
    }

    const previousBehavior = scroller.style.scrollBehavior;

    scroller.style.scrollBehavior = "auto";

    scroller.scrollTop = Math.min(
      Math.max(0, saved.top),
      Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    );

    const frame = window.requestAnimationFrame(() => {
      scroller.style.scrollBehavior = previousBehavior;
    });

    return () => {
      window.cancelAnimationFrame(frame);
      scroller.style.scrollBehavior = previousBehavior;
    };
  }, [pathname]);

  const [time, setTime] = useState("--:--");
  const [period, setPeriod] =
    useState<Period>(initialPeriod);
  const [weather, setWeather] = useState<WeatherState>(initialWeather);
  const atmosphere = weather.atmosphere;
  const [season, setSeason] = useState<Season>(getMadridSeason());

  const enableSeasons = true;


  const imageFor = (section: ClimateSection) =>
    seasonalSceneImage({
      section,
      period,
      atmosphere,
      season,
      enabled: enableSeasons,
    });

  useEffect(() => {
    let active = true;
    const update = () => {
      const now = new Date();

      setTime(
        new Intl.DateTimeFormat("es-ES", {
          timeZone: "Europe/Madrid",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now)
      );

      setPeriod(getMadridPeriod(now));
      setSeason(
        getSeasonOverride(window.location.search) ?? getMadridSeason(now)
      );
    };

    const updateEnvironment = async () => {
      update();
      const override = getWeatherOverride(window.location.search);
      if (override) {
        setWeather({ ...fallbackWeather(), atmosphere: override, source: "override" });
        return;
      }
      const weather = await fetchMadridWeather({ cache: "no-store" });
      if (active) setWeather(weather);
    };

    updateEnvironment();

    const clockInterval = window.setInterval(update, 30000);
    const weatherInterval = window.setInterval(updateEnvironment, 300000);

    return () => {
      active = false;
      window.clearInterval(clockInterval);
      window.clearInterval(weatherInterval);
    };
  }, []);

  useEffect(() => {
    const container = document.querySelector(`.${styles.experience}`);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const element = entry.target as HTMLElement;

          if (entry.isIntersecting) {
            element.classList.add(styles.chapterVisible);
          }
        });
      },
      {
        root: container,
        threshold: 0.12,
      }
    );

    document
      .querySelectorAll(`.${styles.chapter}`)
      .forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    /* VANMOTION_MOTION_V2_HOOK */
    const scroller = document.querySelector<HTMLElement>(`.${styles.experience}`);
    if (!scroller || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const scenes = Array.from(scroller.querySelectorAll<HTMLElement>(`.${styles.chapter}`));
    let revealFrame = 0;
    let wheelFrame = 0;
    let targetScroll = scroller.scrollTop;

    const clamp = (value: number, min: number, max: number) =>
      Math.max(min, Math.min(max, value));

    const updateScenes = () => {
      revealFrame = 0;
      const rootTop = scroller.getBoundingClientRect().top;
      const viewHeight = scroller.clientHeight;
      for (const scene of scenes) {
        const rect = scene.getBoundingClientRect();
        const top = rect.top - rootTop;
        const bottom = rect.bottom - rootTop;
        const entrance = clamp((viewHeight - top) / (viewHeight * 0.5), 0, 1);
        const exit = clamp(bottom / (viewHeight * 0.5), 0, 1);
        const visibility = Math.min(entrance, exit);
        const progress = clamp((viewHeight - top) / (viewHeight + rect.height), 0, 1);
        const scale = 1.09 - 0.055 * (1 - Math.abs(2 * progress - 1));
        scene.style.setProperty("--vm-visibility", visibility.toFixed(3));
        scene.style.setProperty("--vm-shift", `${(1 - visibility) * 32}px`);
        scene.style.setProperty("--vm-image-scale", scale.toFixed(3));
        /* VANMOTION_DEPTH_V4 */
        const isMobile = window.innerWidth <= 700;
        /* VANMOTION · DESKTOP SEAM FIX */
        const rawParallax = (0.5 - progress) * (isMobile ? 128 : 96);
        const imageScale = Number(scale.toFixed(3));
        const inset = rect.height * 0.02;
        const expansion = rect.height * 1.04 * (imageScale - 1);
        const topAligned = scene.dataset.chapter === "03";

        const topSafe = Math.max(
          0, inset + (topAligned ? 0 : expansion / 2) - 2
        );
        const bottomSafe = Math.max(
          0, inset + (topAligned ? expansion : expansion / 2) - 2
        );

        const parallax = isMobile
          ? rawParallax
          : clamp(rawParallax, -bottomSafe, topSafe);
        const distance = 1 - visibility;
        scene.style.setProperty("--vm-image-y", `${parallax.toFixed(1)}px`);
        scene.style.setProperty("--vm-text-z", `${(-(isMobile ? 145 : 60) * distance).toFixed(1)}px`);
        scene.style.setProperty("--vm-tilt", `${((progress < 0.5 ? (isMobile ? 9 : 4) : (isMobile ? -9 : -4)) * distance).toFixed(1)}deg`);
        scene.style.setProperty("--vm-shade", (0.86 + 0.14 * Math.abs(2 * progress - 1)).toFixed(3));
      }
      const heroGrid = scroller.querySelector<HTMLElement>(`.${styles.heroGrid}`);
      const heroCopy = scroller.querySelector<HTMLElement>(`.${styles.heroCopy}`);
      const heroHeight = scroller.querySelector<HTMLElement>(`.${styles.hero}`)?.clientHeight || viewHeight;
      const heroProgress = clamp(scroller.scrollTop / heroHeight, 0, 1);
      const heroMobile = window.innerWidth <= 700;
      heroGrid?.style.setProperty("--vm-hero-y", `${(-(heroMobile ? 58 : 56) * heroProgress).toFixed(1)}px`);
      heroGrid?.style.setProperty("--vm-hero-scale", (1 - (heroMobile ? 0.075 : 0.075) * heroProgress).toFixed(3));
      heroGrid?.style.setProperty("--vm-hero-grid-z", `${(heroMobile ? -125 * heroProgress : 0).toFixed(1)}px`);
      heroCopy?.style.setProperty("--vm-hero-copy-y", `${(-(heroMobile ? 82 : 92) * heroProgress).toFixed(1)}px`);
      heroCopy?.style.setProperty("--vm-hero-copy-z", `${(heroMobile ? 80 * heroProgress : 0).toFixed(1)}px`);
      heroCopy?.style.setProperty("--vm-hero-opacity", (1 - (heroMobile ? 0.24 : 0.32) * heroProgress).toFixed(3));
    };
    const onScroll = () => {
      if (!revealFrame) revealFrame = window.requestAnimationFrame(updateScenes);
    };
    const animateWheel = () => {
      const distance = targetScroll - scroller.scrollTop;
      if (Math.abs(distance) < 0.7) {
        scroller.scrollTop = targetScroll;
        wheelFrame = 0;
        return;
      }
      scroller.scrollTop += distance * 0.2;
      wheelFrame = window.requestAnimationFrame(animateWheel);
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientHeight : 1;
      if (!wheelFrame) targetScroll = scroller.scrollTop;
      targetScroll = clamp(
        targetScroll + event.deltaY * unit * 0.65,
        0,
        scroller.scrollHeight - scroller.clientHeight
      );
      if (!wheelFrame) wheelFrame = window.requestAnimationFrame(animateWheel);
    };

    updateScenes();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    if (window.matchMedia("(pointer: fine)").matches) {
      scroller.addEventListener("wheel", onWheel, { passive: false });
    }
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onScroll);
      window.cancelAnimationFrame(revealFrame);
      window.cancelAnimationFrame(wheelFrame);
    };
  }, []);

  useEffect(() => {
    /*
     * VANMOTION_SAFARI_VISUAL_V8
     * Safari: interpolación visual propia.
     * Firefox conserva exactamente su comportamiento actual.
     */
    const isSafari =
      /Safari/i.test(navigator.userAgent) &&
      !/Chrome|Chromium|CriOS|Edg|OPR|FxiOS/i.test(navigator.userAgent);

    if (!isSafari) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const scroller =
      document.querySelector<HTMLElement>(`.${styles.experience}`);

    if (!scroller) return;

    const scenes = Array.from(
      scroller.querySelectorAll<HTMLElement>(`.${styles.chapter}`)
    );

    type MotionState = {
      opacity: number;
      imageY: number;
      scale: number;
      shift: number;
      textZ: number;
      tilt: number;
    };

    const states = new Map<HTMLElement, MotionState>();
    let frame = 0;

    const clamp = (value: number, min: number, max: number) =>
      Math.max(min, Math.min(max, value));

    const render = () => {
      frame = 0;

      const rootTop = scroller.getBoundingClientRect().top;
      const viewHeight = scroller.clientHeight;

      let keepAnimating = false;

      for (const scene of scenes) {
        const rect = scene.getBoundingClientRect();
        const top = rect.top - rootTop;
        const bottom = rect.bottom - rootTop;

        /*
         * Recorrido largo para que el texto no desaparezca
         * en los últimos centímetros de la sección.
         */
        const entrance = clamp(
          (viewHeight - top) / (viewHeight * 0.88),
          0,
          1
        );

        const exit = clamp(
          bottom / (viewHeight * 1.65),
          0,
          1
        );

        const targetOpacity = Math.min(entrance, exit);

        const progress = clamp(
          (viewHeight - top) / (viewHeight + rect.height),
          0,
          1
        );

        /*
         * Movimiento más perceptible de la fotografía:
         * aproximadamente +90px -> -90px.
         */
        const isMobile = window.innerWidth <= 700;

        const targetImageY =
          (0.5 - progress) * (isMobile ? 128 : 96);

        /*
         * Safari: recorrido de zoom algo más marcado.
         * Mantiene un máximo contenido para no volver al recorte anterior.
         */
        const targetScale = isMobile
          ? 1.008
          : 1.105 - 0.085 * (1 - Math.abs(2 * progress - 1));

        /*
         * Mismo movimiento progresivo de los rótulos que Firefox.
         */
        const distance = 1 - targetOpacity;
        const targetShift = distance * 32;
        const targetTextZ = -(isMobile ? 145 : 60) * distance;
        const targetTilt =
          (progress < 0.5
            ? (isMobile ? 9 : 4)
            : (isMobile ? -9 : -4)) * distance;

        let state = states.get(scene);

        if (!state) {
          state = {
            opacity: targetOpacity,
            imageY: targetImageY,
            scale: targetScale,
            shift: targetShift,
            textZ: targetTextZ,
            tilt: targetTilt,
          };
          states.set(scene, state);
        }

        /*
         * Interpolación nuestra, no transition de Safari.
         * Esto obliga a pasar por los valores intermedios.
         */
        state.opacity += (targetOpacity - state.opacity) * 0.075;
        state.imageY += (targetImageY - state.imageY) * 0.18;
        state.scale += (targetScale - state.scale) * 0.18;
        state.shift += (targetShift - state.shift) * 0.16;
        state.textZ += (targetTextZ - state.textZ) * 0.16;
        state.tilt += (targetTilt - state.tilt) * 0.16;

        if (
          Math.abs(targetOpacity - state.opacity) > 0.002 ||
          Math.abs(targetImageY - state.imageY) > 0.08 ||
          Math.abs(targetScale - state.scale) > 0.0002 ||
          Math.abs(targetShift - state.shift) > 0.08 ||
          Math.abs(targetTextZ - state.textZ) > 0.08 ||
          Math.abs(targetTilt - state.tilt) > 0.01
        ) {
          keepAnimating = true;
        }

        const content =
          scene.querySelector<HTMLElement>(`.${styles.chapterContent}`);

        const number =
          scene.querySelector<HTMLElement>(`.${styles.chapterNumber}`);

        const image =
          scene.querySelector<HTMLElement>(`.${styles.chapterImage}`);

        /*
         * Sin transición CSS.
         * El suavizado ya lo hacemos frame a frame.
         */
        content?.style.setProperty(
          "transition",
          "none",
          "important"
        );

        number?.style.setProperty(
          "transition",
          "none",
          "important"
        );

        image?.style.setProperty(
          "transition",
          "none",
          "important"
        );

        /*
         * Overscan vertical para Safari:
         * evita que el parallax deje ver el fondo negro entre portadas.
         */
        image?.style.setProperty(
          "inset",
          isMobile && scene.dataset.chapter === "03"
            ? "-4px 0 -12px"
            : isMobile ? "-8px 0" : "-56px 0",
          "important"
        );

        image?.style.setProperty(
          "background-size",
          "cover",
          "important"
        );

        image?.style.setProperty(
          "background-position",
          "center center",
          "important"
        );

        image?.style.setProperty(
          "background-repeat",
          "no-repeat",
          "important"
        );

        content?.style.setProperty(
          "opacity",
          "1",
          "important"
        );

        content?.style.setProperty(
          "transform",
          `translate3d(0, ${state.shift.toFixed(1)}px, 0)`,
          "important"
        );

        /*
         * Safari pinta la opacidad directamente sobre cada pieza visible.
         * Evita el salto de opacidad del contenedor 3D.
         */
        const textParts = content?.querySelectorAll<HTMLElement>(
          `h2, .${styles.kicker}, .${styles.chapterFooter}`
        );

        textParts?.forEach((part) => {
          part.style.setProperty(
            "opacity",
            state.opacity.toFixed(3),
            "important"
          );

          part.style.setProperty(
            "transition",
            "none",
            "important"
          );
        });

        number?.style.setProperty(
          "opacity",
          state.opacity.toFixed(3),
          "important"
        );

        image?.style.setProperty(
          "transform",
          isMobile
            ? `translate3d(0, ${(state.imageY * (
              scene.dataset.chapter === "03"
                ? 0.055
                : 0.12
            )).toFixed(1)}px, 0) scale(${state.scale.toFixed(4)})`
            : `translate3d(0, ${state.imageY.toFixed(1)}px, 0) scale(${state.scale.toFixed(4)})`,
          "important"
        );
      }

      if (keepAnimating) {
        frame = window.requestAnimationFrame(render);
      }
    };

    const requestRender = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(render);
      }
    };

    render();

    scroller.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestRender);

    return () => {
      scroller.removeEventListener("scroll", requestRender);
      window.removeEventListener("resize", requestRender);

      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  useEffect(() => {
    /* VANMOTION_LAST_O_SPIN_HOOK */
    const scroller = document.querySelector<HTMLElement>(`.${styles.experience}`);
    const ending = scroller?.querySelector<HTMLElement>(`.${styles.ending}`);
    const lastO = ending?.querySelector<HTMLElement>(`.${styles.endingSpin}`);
    if (!scroller || !ending || !lastO) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.75) {
          ending.classList.add(styles.endingActive);
        } else if (!entry.isIntersecting) {
          ending.classList.remove(styles.endingActive);
        }
      },
      { root: scroller, threshold: [0, 0.75] }
    );
    observer.observe(lastO);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    /* VANMOTION_PHRASE_V4_HOOK */
    const scroller = document.querySelector<HTMLElement>(`.${styles.experience}`);
    const ending = scroller?.querySelector<HTMLElement>(`.${styles.ending}`);
    const word = ending?.querySelector<HTMLElement>(`.${styles.endingMotion}`);
    if (!scroller || !ending || !word) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.15) {
          ending.classList.add(styles.endingPhraseActive);
        } else if (!entry.isIntersecting) {
          ending.classList.remove(styles.endingPhraseActive);
        }
      },
      { root: scroller, threshold: [0, 0.15] }
    );
    observer.observe(word);
    return () => observer.disconnect();
  }, []);

  const chapters = [
    {
      number: "01",
      kicker: language === "es" ? "LA MÁQUINA" : "THE MACHINE",
      title: language === "es" ? "Vehículos" : "Vehicles",
      text: language === "es" ? "Máquinas con historia. Elegidas por lo que nos hacen sentir." : "Machines with history. Selected for what they make us feel.",
      image: imageFor("vehicles"),
      href: language === "es" ? "/coleccion" : "/en-us/coleccion",
      link: language === "es" ? "Explorar colección" : "Explore collection",
    },
    {
      number: "02",
      kicker: language === "es" ? "EL SONIDO" : "THE SOUND",
      title: language === "es" ? "Música" : "Music",
      text: language === "es" ? "Sonido, atmósfera y carretera. Parte de una misma cultura." : "Sound, atmosphere and the road. Part of the same culture.",
      image: imageFor("music"),
      href: language === "es" ? "/musica" : "/en-us/musica",
      link: language === "es" ? "Entrar en el sonido" : "Enter sound",
    },
    {
      number: "03",
      kicker: language === "es" ? "LA CALLE" : "THE STREET",
      title: language === "es" ? "Ropa urbana" : "Streetwear",
      text: language === "es" ? "Ropa sencilla, hecha para la calle." : "Simple clothing, made for the street.",
      image: imageFor("streetwear"),
      href: "/ropa",
      link: language === "es" ? "Ver ropa" : "View clothing",
    },
  ];

  return (
    <main
      className={styles.experience}
      data-vanmotion-home-scroll="true"
      data-period={period}
      data-season={season}
      data-atmosphere={atmosphere}
      data-weather-source={weather.source}
      data-weather-code={weather.weatherCode ?? ""}
      data-cloud-cover={weather.cloudCover ?? ""}
    >

      <header className={styles.header}>
        <Link
          href={language === "es" ? "/" : "/en-us"}
          className={styles.brand}
        >
          VANMOTION
        </Link>

        <div className={styles.place}>
          MADRID · {time}
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <div className={styles.heroEyebrow}>
              {language === "es"
                ? "VANMOTION · CULTURA AUTOMOVILÍSTICA"
                : "VANMOTION · AUTOMOTIVE CULTURE"}
            </div>

            <h1>
              {language === "es" ? "Vehículos." : "Vehicles."}
              <br />
              {language === "es" ? "Música." : "Music."}
              <br />
              {language === "es" ? "Ropa." : "Street."}
            </h1>

            <p>
              {language === "es"
                ? "Cultura del automóvil, sonido y ropa urbana."
                : "Automotive culture, sound and streetwear."}
              <br />
              {language === "es"
                ? "Nacido en Madrid bajo una misma identidad."
                : "Born in Madrid under one identity."}
            </p>

            <div className={styles.heroMeta}>
              <span>MADRID</span>
              <span>{language === "es" ? "INDEPENDIENTE" : "INDEPENDENT"}</span>
              
            </div>

            <div className={styles.heroScroll}>
              {language === "es"
                ? "BAJA PARA EXPLORAR ↓"
                : "SCROLL TO EXPLORE ↓"}
            </div>
          </div>

          <div className={styles.heroGrid}>
            <Link
              href={
                language === "es"
                  ? "/coleccion"
                  : "/en-us/coleccion"
              }
              className={`${styles.heroCard} ${styles.heroVehicle}`}
            >
              <div
                className={styles.heroCardMedia}
                aria-hidden="true"
              >
                <Image
                  src={imageFor("vehicles")}
                  alt=""
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 700px) 100vw, 55vw"
                  quality={75}
                  className={styles.heroCardImage}
                />
              </div>
              <span>{language === "es" ? "VEHÍCULOS" : "VEHICLES"}</span>
            </Link>

            <Link
              href={
                language === "es"
                  ? "/musica"
                  : "/en-us/musica"
              }
              className={`${styles.heroCard} ${styles.heroMusic}`}
            >
              <div
                className={styles.heroCardMedia}
                aria-hidden="true"
              >
                <Image
                  src={imageFor("music")}
                  alt=""
                  fill
                  sizes="(max-width: 700px) 100vw, 45vw"
                  quality={75}
                  className={styles.heroCardImage}
                />
              </div>
              <span>{language === "es" ? "MÚSICA" : "MUSIC"}</span>
            </Link>

            <Link
              href="/ropa"
              className={`${styles.heroCard} ${styles.heroStreet}`}
            >
              <div
                className={styles.heroCardMedia}
                aria-hidden="true"
              >
                <Image
                  src={imageFor("streetwear")}
                  alt=""
                  fill
                  sizes="(max-width: 700px) 100vw, 45vw"
                  quality={75}
                  className={`${styles.heroCardImage} ${styles.heroStreetImage}`}
                />
              </div>
              <span>{language === "es" ? "ROPA" : "STREETWEAR"}</span>
            </Link>
          </div>
        </div>
      </section>

      {chapters.map((chapter) => (
        <section
          className={styles.chapter}
          key={chapter.number}
          data-chapter={chapter.number}
          data-vanmotion-mobile-hero-pan={
            chapter.number === "03"
              ? "streetwear-chapter"
              : undefined
          }
        >
          {chapter.number === "03" && (
            <MobileHeroPan
              key={chapter.image}
              target="streetwear-chapter"
            />
          )}
          <div className={styles.chapterImage}>
            <Image
              src={chapter.image}
              alt=""
              fill
              sizes="100vw"
              quality={75}
              className={styles.chapterImageAsset}
              data-vanmotion-mobile-hero-pan-image={
                chapter.number === "03" ? "true" : undefined
              }
            />
          </div>

          <div className={styles.chapterShade} />

          <div className={styles.chapterNumber}>
            {chapter.number}
          </div>

          <div className={styles.chapterContent}>
            <span className={styles.kicker}>
              {chapter.kicker}
            </span>

            <h2>{chapter.title}</h2>

            <div className={styles.chapterFooter}>
              <p>{chapter.text}</p>

              <Link href={chapter.href} className={styles.link}>
                {chapter.link} ↗
              </Link>
            </div>
          </div>
        </section>
      ))}

      {vehicleSelection}

      <section
        className={styles.communityTeaser}
        aria-labelledby="vanmotion-community-title"
      >
        <div className={styles.communityTeaserCopy}>
          <span className={styles.communityTeaserEyebrow}>VANMOTION / COMMUNITY</span>
          <h2 id="vanmotion-community-title">
            {language === "es" ? "Conversaciones abiertas." : "Open conversations."}
          </h2>
          <p>
            {language === "es"
              ? "Música, streetwear y máquinas. Ideas y proyectos para compartir."
              : "Music, streetwear and machines. Ideas and projects worth sharing."}
          </p>
        </div>
        <Link href={language === "es" ? "/community" : "/en-us/community"} className={styles.communityTeaserLink}>
          {language === "es" ? "Explorar la comunidad" : "Explore community"}
          <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <section className={styles.ending}>
        <div className={styles.endingSmall}>
          VANMOTION · AUTOMOTIVE CULTURE
        </div>

        <h2>
          Madrid.
          <br />
          {language === "es" ? (
            <>
              <span className={styles.endingFirst}>Siempre</span>{" "}
              <span className={styles.endingSecond}>en</span>{" "}
              <span className={styles.endingMotion}>
                movimient<span className={styles.endingSpin}>o</span><span className={styles.endingDot}>.</span>
              </span>
            </>
          ) : (
            <>
              <span className={styles.endingFirst}>Always</span>{" "}
              <span className={styles.endingMotion}>
                m<span className={styles.endingSpin}>o</span>ving<span className={styles.endingDot}>.</span>
              </span>
            </>
          )}
        </h2>

        <div className={styles.endingLinks}>
          <nav
            className={styles.endingNav}
            aria-label={
              language === "es"
                ? "Enlaces de VANMOTION"
                : "VANMOTION links"
            }
          >
            <Link href="/contacto">
              {language === "es" ? "Contacto" : "Contact"} ↗
            </Link>

            <Link
              href={
                language === "es"
                  ? "/reconocimientos"
                  : "/en-us/reconocimientos"
              }
            >
              {language === "es"
                ? "Reconocimientos"
                : "Recognition"} ↗
            </Link>

            <Link href="/aviso-legal">
              Legal ↗
            </Link>
          </nav>

          <nav className={styles.endingSecondaryNav}
            aria-label={language === "es"
              ? "Enlaces adicionales"
              : "Additional links"}>

            <Link href={language === "es"
              ? "/noticias" : "/en-us/noticias"}>
              {language === "es" ? "Noticias" : "News"}
            </Link>

            <Link href={language === "es"
              ? "/community" : "/en-us/community"}>
              {language === "es" ? "Comunidad" : "Community"}
            </Link>

            <Link href="/condiciones-compra">
              {language === "es"
                ? "Condiciones de compra" : "Purchase conditions"}
            </Link>

            <Link href="/desistimiento">
              {language === "es" ? "Desistimiento" : "Withdrawal"}
            </Link>

            <Link href="/privacidad">
              {language === "es" ? "Privacidad" : "Privacy"}
            </Link>

            <Link href="/cookies">Cookies</Link>
          </nav>
        </div>

        <div className={styles.endingBottom}>
          
          <span>© VANMOTION</span>
        </div>
      </section>
    </main>
  );
}
