"use client";

// VANMOTION_IMMERSIVE_MODE_V3
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/app/components/language/LanguageProvider";
import styles from "./ImmersiveMode.module.css";

type WebKitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void | Promise<void>;
};
type WebKitElement = HTMLElement & {
  webkitRequestFullscreen?: () => void | Promise<void>;
};
function fullElement(): Element | null {
  const doc = document as WebKitDocument;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

export default function ImmersiveMode({ language: selectedLanguage }: { language?: "es" | "en" }) {
  const { language } = useLanguage();
  const en = (selectedLanguage ?? language) === "en";
  const [active, setActive] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    function sync() { setActive(fullElement() === document.documentElement); }
    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  useEffect(() => {
    if (!help) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setHelp(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [help]);

  async function toggle() {
    if (help) { setHelp(false); return; }
    const doc = document as WebKitDocument;
    const root = document.documentElement as WebKitElement;
    try {
      if (fullElement() === root) {
        if (typeof doc.exitFullscreen === "function") await doc.exitFullscreen();
        else if (typeof doc.webkitExitFullscreen === "function") await doc.webkitExitFullscreen();
        else setHelp(true);
      } else if (typeof root.requestFullscreen === "function" && doc.fullscreenEnabled !== false) {
        await root.requestFullscreen({ navigationUI: "hide" });
      } else if (typeof root.webkitRequestFullscreen === "function" && doc.webkitFullscreenEnabled !== false) {
        await root.webkitRequestFullscreen();
      } else setHelp(true);
    } catch { setHelp(true); }
  }
  const label = active ? (en ? "Exit full screen" : "Salir de pantalla completa") :
    (en ? "Enter full screen" : "Activar pantalla completa");

  return (
    <>
      <button type="button" className={styles.toggle} data-vm-immersive-toggle
        onClick={toggle} aria-label={label} title={label} aria-pressed={active}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {active ? <path d="M3 9h6V3 M21 9h-6V3 M3 15h6v6 M21 15h-6v6" /> :
            <path d="M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6" />}
        </svg>
      </button>
      {help && createPortal(
        <div className={styles.help} role="status">
          <p>{en ? "Full screen is unavailable in this browser or context. On iPhone, open VANMOTION in Safari, use Share → Add to Home Screen, and enable Open as Web App if offered. Then open it from your Home Screen." :
            "La pantalla completa no está disponible en este navegador o contexto. En iPhone, abre VANMOTION en Safari, pulsa Compartir → Añadir a pantalla de inicio y activa Abrir como app web si aparece. Después abre VANMOTION desde su icono."}</p>
          <button type="button" onClick={() => setHelp(false)}>{en ? "Close" : "Cerrar"}</button>
        </div>, document.body)}
    </>
  );
}
