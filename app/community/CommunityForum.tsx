/* eslint-disable @next/next/no-img-element -- Raw img is intentional here for dynamic/external/preview media. */
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import styles from "./community.module.css";
import { useMusicPlayer } from "@/app/components/music/MusicPlayerContext";
import { useLanguage } from "@/app/components/language/LanguageProvider";
import type { Language } from "@/app/language";

type ForumKey =
  | "MUSIC"
  | "FASHION"
  | "AUTOMOTIVE";

type AuthStep =
  | "topic"
  | "identity"
  | "code"
  | "authenticated";

type CommunityAuthor = {
  id: string;
  username: string;
  displayName: string | null;
  role:
    | "MEMBER"
    | "MODERATOR"
    | "ADMIN";
};

type CommunityAttachment = {
  id: string;
  url: string;
  type: string;
};

type CommunityTopic = {
  id: string;
  category: ForumKey;
  title: string;
  body: string;
  allowAutoTranslation: boolean;
  status:
    | "OPEN"
    | "LOCKED"
    | "HIDDEN";
  author: CommunityAuthor;
  attachments:
    CommunityAttachment[];
  createdAt: string;
  updatedAt: string;
  _count?: { replies: number };
};

type CommunityReply = {
  id: string;
  body: string;
  topicId: string;
  allowAutoTranslation: boolean;
  author: CommunityAuthor;
  createdAt: string;
  updatedAt: string;
};

type TranslationKind = "topic-title" | "topic-body" | "reply-body";
type TranslationPart = { kind: TranslationKind; id: string; source: string };
type TranslationResult = {
  kind: TranslationKind;
  id: string;
  text: string;
  sourceLanguage: string | null;
};

const forums = [
  {
    title: "MUSIC" as ForumKey,
    image: "/images/community/music-artist-v141.webp",
    text: { es: "Artistas emergentes · Estrenos · Propuestas", en: "Emerging artists · New releases · Submissions" },
  },
  {
    title: "FASHION" as ForumKey,
    image: "/ropa/drop02/heavyweight-hoodie/lifestyle-59972330c086e22c23d3.webp",
    text: { es: "Ropa urbana · Diseñadores independientes · Ideas", en: "Streetwear · Independent fashion creators · Ideas" },
  },
  {
    title: "AUTOMOTIVE" as ForumKey,
    image: "/images/community/pathfinder-expedition-v14.webp",
    text: { es: "4x4 · Camperizaciones · Restauraciones", en: "4x4 · Camper builds · Restorations" },
  },
];

const forumContent = {
  MUSIC: {
    intro: {
      es: "Una comunidad para artistas emergentes, músicos y creadores. Presenta tus nuevas canciones, comparte tus proyectos y da a conocer tu sonido. Un espacio para descubrir talento, promocionar tus creaciones y conectar con otros artistas.",
      en: "A community for emerging artists, musicians and creators. Present your latest tracks, share your projects and introduce your sound to a new audience. A space to discover new talent, promote your creations and connect with other artists.",
    },
    topics: [],
  },

  FASHION: {
    intro: {
      es: "Una comunidad para diseñadores independientes, creadores de moda y marcas emergentes. Muestra tus colecciones, comparte tus diseños y enseña el proceso creativo de cada pieza. Un espacio para descubrir ideas, talento y nuevas propuestas de moda.",
      en: "A community for independent designers, fashion creators and emerging brands. Showcase your collections, share your designs and reveal the creative process behind every piece. A space to discover new ideas, talent and unique fashion proposals.",
    },
    topics: [],
  },

  AUTOMOTIVE: {
    intro: {
      es: "Una comunidad para creadores, preparadores y aficionados al motor. Comparte camperizaciones, proyectos 4x4, vehículos especiales y transformaciones a medida. Un espacio para mostrar ideas, procesos y experiencias detrás de cada vehículo.",
      en: "A community for vehicle builders, creators and enthusiasts. Share camper conversions, 4x4 projects, unique builds and custom transformations. A space to showcase ideas, processes and experiences behind every vehicle.",
    },
    topics: [],
  },
};

export default function CommunityForum({ language: initialLanguage }: { language: Language }) {
  // V6: cambiar ES/EN sin desmontar este componente ni perder panel, texto o fotos.
  const { language: selectedLanguage } = useLanguage();
  const { videoSessionActive } = useMusicPlayer();
  const language: Language = selectedLanguage || initialLanguage;
  const t = (en: string, es: string) => language === "es" ? es : en;
  const categoryLabel = (category: ForumKey) => {
    if (language !== "es") return category;
    return category === "MUSIC" ? "MÚSICA" : category === "FASHION" ? "MODA" : "MOTOR";
  };
  const [activeForum, setActiveForum] =
    useState<ForumKey | null>(null);
  // En móvil, tocar la ficha muestra la cortina; solo ENTRAR abre el foro.
  const [highlightedForum, setHighlightedForum] = useState<ForumKey | null>(null);

  const [showComposer, setShowComposer] =
    useState(false);

  const [authStep, setAuthStep] =
    useState<AuthStep>("topic");

  const [title, setTitle] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [images, setImages] =
    useState<File[]>([]);

  const [email, setEmail] =
    useState("");

  const [username, setUsername] =
    useState("");

  const [code, setCode] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [topics, setTopics] =
    useState<CommunityTopic[]>([]);
  const [topicsLoaded, setTopicsLoaded] = useState(false);
  const [topicsError, setTopicsError] = useState(false);
  const [reloadTopics, setReloadTopics] = useState(0);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesError, setRepliesError] = useState(false);
  const [reloadReplies, setReloadReplies] = useState(0);
  const [replyAuth, setReplyAuth] = useState(false);
  const [replySending, setReplySending] = useState(false);
  const replyBusy = useRef(false);
  const panelRef = useRef<HTMLElement>(null);
  const [expandedImage, setExpandedImage] = useState<CommunityAttachment | null>(null);

  const [selectedTopic, setSelectedTopic] =
    useState<CommunityTopic | null>(null);

  const [replyText, setReplyText] =
    useState("");
  const [allowTopicTranslation, setAllowTopicTranslation] = useState(false);
  const [allowReplyTranslation, setAllowReplyTranslation] = useState(false);

  const [replies, setReplies] =
    useState<CommunityReply[]>([]);

  // Se conserva siempre el original. La cache de servidor está en PostgreSQL.
  const [translatedParts, setTranslatedParts] = useState<Record<string, TranslationResult>>({});
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});
  const requestedTranslations = useRef(new Set<string>());

  const partKey = (kind: TranslationKind, id: string) => `${language}:${kind}:${id}`;
  const originalKey = (kind: "topic" | "reply", id: string) => `${kind}:${id}`;
  const displayPart = (source: string, kind: TranslationKind, id: string) => {
    const original = originalKey(kind === "reply-body" ? "reply" : "topic", id);
    return showOriginal[original] ? source : translatedParts[partKey(kind, id)]?.text ?? source;
  };
  const isTranslated = (source: string, kind: TranslationKind, id: string) => {
    const result = translatedParts[partKey(kind, id)];
    return Boolean(result && result.text !== source && result.sourceLanguage?.toLowerCase() !== language);
  };
  const toggleOriginal = (kind: "topic" | "reply", id: string) => {
    const key = originalKey(kind, id);
    setShowOriginal((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  useEffect(() => {
    if (!activeForum) return;

    const parts: TranslationPart[] = [];
    for (const topic of topics) {
      if (topic.category !== activeForum || !topic.allowAutoTranslation) continue;
      parts.push({ kind: "topic-title", id: topic.id, source: topic.title });
      parts.push({ kind: "topic-body", id: topic.id, source: topic.body });
    }
    if (selectedTopic && selectedTopic.category === activeForum) {
      for (const reply of replies) {
        if (!reply.allowAutoTranslation) continue;
        parts.push({ kind: "reply-body", id: reply.id, source: reply.body });
      }
    }

    if (selectedTopic) {
      const priority = (part: TranslationPart) => part.id === selectedTopic.id ? 0 : part.kind === "reply-body" ? 1 : 2;
      parts.sort((left, right) => priority(left) - priority(right));
    }
    const pending = parts.filter((part) => {
      const key = `${language}:${part.kind}:${part.id}`;
      if (requestedTranslations.current.has(key)) return false;
      requestedTranslations.current.add(key);
      return true;
    });
    if (!pending.length) return;

    // Lotes reducidos para mantener tiempos de respuesta y controlar consumo.
    const batches: TranslationPart[][] = [];
    let batch: TranslationPart[] = [];
    let length = 0;
    for (const part of pending) {
      if (batch.length >= 2 || (batch.length && length + part.source.length > 6000)) {
        batches.push(batch);
        batch = [];
        length = 0;
      }
      batch.push(part);
      length += part.source.length;
    }
    if (batch.length) batches.push(batch);

    async function translate() {
      for (const group of batches) {
        try {
          const response = await fetch("/api/community/translations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              target: language,
              entries: group.map(({ kind, id }) => ({ kind, id })),
            }),
          });
          if (!response.ok) throw new Error(`Traducción no disponible (${response.status})`);
          const data: { translations?: TranslationResult[]; limited?: boolean; unavailable?: boolean } = await response.json();
          const received = new Set((data.translations || []).map((item) => `${language}:${item.kind}:${item.id}`));
          for (const item of group) {
            const key = `${language}:${item.kind}:${item.id}`;
            if (!received.has(key)) requestedTranslations.current.delete(key);
          }
          if (Array.isArray(data.translations)) {
            setTranslatedParts((previous) => {
              const next = { ...previous };
              for (const item of data.translations || []) {
                next[`${language}:${item.kind}:${item.id}`] = item;
              }
              return next;
            });
          }
        } catch {
          // Liberar las solicitudes fallidas para permitir otro intento al navegar.
          for (const item of group) {
            requestedTranslations.current.delete(`${language}:${item.kind}:${item.id}`);
          }
          // Los siguientes lotes pueden contener traducciones ya guardadas.
        }
      }
    }
    void translate();
  }, [activeForum, language, replies, selectedTopic, topics]);

  useEffect(() => {
    if (!activeForum) return;
    const controller = new AbortController();
    setTopicsLoaded(false);
    setTopicsError(false);
    async function loadTopics() {
      try {
        const response = await fetch(`/api/community/topics?category=${activeForum}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Could not load topics");
        const data = await response.json();
        if (!controller.signal.aborted) { setTopics(data.topics || []); setTopicsLoaded(true); }
      } catch {
        if (!controller.signal.aborted) setTopicsError(true);
      }
    }
    void loadTopics();
    return () => controller.abort();
  }, [activeForum, reloadTopics]);

  const selectedTopicId = selectedTopic?.id;
  useEffect(() => {
    setReplies([]);
    setRepliesError(false);
    if (!selectedTopicId) { setRepliesLoading(false); return; }
    const controller = new AbortController();
    setRepliesLoading(true);
    async function loadReplies() {
      try {
        const response = await fetch(`/api/community/replies?topicId=${selectedTopicId}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Could not load replies");
        const data = await response.json();
        if (!controller.signal.aborted) setReplies(data.replies || []);
      } catch {
        if (!controller.signal.aborted) setRepliesError(true);
      } finally {
        if (!controller.signal.aborted) setRepliesLoading(false);
      }
    }
    void loadReplies();
    return () => controller.abort();
  }, [selectedTopicId, reloadReplies]);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    if (activeForum) panelRef.current?.focus({ preventScroll: true });
  }, [activeForum, selectedTopicId, showComposer]);

  const dateLabel = (value: string) => new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-GB", { dateStyle: "medium", timeZone: "Europe/Madrid" }).format(new Date(value));
  const authorLabel = (author: CommunityAuthor) => author?.displayName || author?.username || t("Community member", "Miembro de la comunidad");
  const excerpt = (value: string) => {
    const clean = value.replace(/\s+/g, " ").trim();
    return clean.length > 230 ? clean.slice(0, 227).trimEnd() + "…" : clean;
  };

  const content =
    activeForum
      ? forumContent[activeForum]
      : null;

  const realTopics = topics.filter(
    (topic) =>
      topic.category === activeForum,
  );

  function resetComposer() {
    setShowComposer(false);
    setAuthStep("topic");
    setTitle("");
    setMessage("");
    setImages([]);
    setAllowTopicTranslation(false);
    setEmail("");
    setUsername("");
    setCode("");
    setError("");
    setLoading(false);
  }

  function openForum(forum: ForumKey) {
    setTopics([]);
    setTopicsLoaded(false);
    setTopicsError(false);
    setActiveForum(forum);
    setHighlightedForum(null);
    resetComposer();
  }

  function closePanel() {
    if (replyBusy.current || loading) return;
    closeTopic();
    setActiveForum(null);
    resetComposer();
  }

  function closeTopic() {
    if (replyBusy.current || loading) return;
    setAllowReplyTranslation(false);
    setReplyText("");
    setReplyAuth(false);
    setExpandedImage(null);
    setError("");
    setAuthStep("topic");
    setSelectedTopic(null);
  }

  function openTopic(topic: CommunityTopic) {
    setReplyText("");
    setReplies([]);
    setRepliesLoading(true);
    setReplyAuth(false);
    setError("");
    setAuthStep("topic");
    setSelectedTopic(topic);
  }

  async function sendReply() {
    if (!replyText.trim() || !selectedTopic?.id || replyBusy.current || repliesLoading || repliesError || selectedTopic.status !== "OPEN") return;
    replyBusy.current = true;
    setReplySending(true);
    setError("");
    const topicId = selectedTopic.id;
    try {
      const response = await fetch("/api/community/replies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText, topicId, allowAutoTranslation: allowReplyTranslation }),
      });
      if (response.status === 401) {
        setReplyAuth(true);
        setAuthStep("identity");
        setCode("");
        return;
      }
      if (!response.ok) {
        setError(response.status === 409 ? t("This conversation is closed.", "Esta conversación está cerrada.") : t("Could not send your reply. Please try again.", "No se pudo enviar tu respuesta. Inténtalo de nuevo."));
        return;
      }
      const data = await response.json();
      if (!data.reply?.id) throw new Error("Missing reply");
      setReplies(previous => [...previous.filter(item => item.id !== data.reply.id), data.reply]);
      setTopics(previous => previous.map(item => item.id === topicId ? { ...item, _count: { replies: (item._count?.replies ?? replies.length) + 1 } } : item));
      setReplyText("");
      setAllowReplyTranslation(false);
    } catch {
      setError(t("Connection error. Please try again.", "Error de conexión. Inténtalo de nuevo."));
    } finally {
      replyBusy.current = false;
      setReplySending(false);
    }
  }

  async function requestCode() {
    setError("");

    if (
      !email.trim() ||
      !username.trim()
    ) {
      setError(
        t('Enter your email and community name.', 'Introduce tu correo y tu nombre de usuario.'),
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/community/auth/request-code",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            email,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ||
            t('We could not send the access code.', 'No hemos podido enviarte el código de acceso.'),
        );
        return;
      }

      setAuthStep("code");
    } catch {
      setError(
        t('Connection error. Please try again.', 'Error de conexión. Inténtalo de nuevo.'),
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    setError("");

    if (!/^\d{6}$/.test(code.trim())) {
      setError(
        t('Enter the 6-digit code.', 'Introduce el código de seis cifras.'),
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/community/auth/verify-code",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            email,
            username,
            code,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ||
            t('We could not verify the code.', 'No hemos podido verificar el código.'),
        );
        return;
      }

      setAuthStep("authenticated");
      if (replyAuth) setReplyAuth(false);
    } catch {
      setError(
        t('Connection error. Please try again.', 'Error de conexión. Inténtalo de nuevo.'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className={`${styles.forums} ${
        videoSessionActive ? styles.forumsVideoActive : ""
      }`}>
        {forums.map((forum) => (
          <article
            key={forum.title}
            className={`${styles.card} ${highlightedForum === forum.title ? styles.cardHighlighted : ""}`}
          >
            <button
              type="button"
              className={styles.cardTouchSurface}
              aria-label={t(`Preview ${categoryLabel(forum.title)}`, `Mostrar efecto de ${categoryLabel(forum.title)}`)}
              onClick={() => {
                if (window.matchMedia("(max-width: 800px)").matches) {
                  setHighlightedForum((current) => current === forum.title ? null : forum.title);
                } else {
                  openForum(forum.title);
                }
              }}
            />
            <div
              className={styles.cardImage}
              style={{
                backgroundImage: `url("${forum.image}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
              }}
            >


              <div
                className={styles.reveal}
                aria-hidden="true"
              />
            </div>

            <div className={styles.cardInfo}>

              <div
                className={styles.cardText}
              >
                <h2>
                  {categoryLabel(forum.title)}
                </h2>

                <p>{forum.text[language]}</p>
              </div>

              <button
                type="button"
                className={styles.cardAction}
                onClick={() => openForum(forum.title)}
              >
                {t("ENTER", "ENTRAR")}
              </button>
            </div>
          </article>
        ))}
      </section>

      {content && activeForum && (
        <div
          className={
            styles.panelBackdrop
          }
          onClick={closePanel}
        >
          <section
            className={
              styles.forumPanel
            }
            ref={panelRef}
            tabIndex={-1}
            aria-label={categoryLabel(activeForum)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                if (expandedImage) setExpandedImage(null);
                else if (selectedTopic) closeTopic();
                else closePanel();
              }
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {selectedTopic ? (
              <div className={styles.v15Detail}>
                <div className={styles.v15Toolbar}>
                  <button type="button" className={styles.v15TextButton} onClick={closeTopic} disabled={replySending || loading}>{t("← Back to topics", "← Volver a publicaciones")}</button>
                  <span>{categoryLabel(activeForum)} / VANMOTION</span>
                  <button type="button" className={styles.closePanel} onClick={closePanel} disabled={replySending || loading} aria-label={t("Close", "Cerrar")}>×</button>
                </div>
                <header className={styles.v15ArticleHead}>
                  <span className={styles.v15Kicker}>{categoryLabel(activeForum)} · {t("COMMUNITY PROJECT", "PROYECTO DE LA COMUNIDAD")}</span>
                  <h2>{displayPart(selectedTopic.title, "topic-title", selectedTopic.id)}</h2>
                  <div className={styles.v15Meta}>{authorLabel(selectedTopic.author)} · {dateLabel(selectedTopic.createdAt)}</div>
                </header>
                {!!selectedTopic.attachments?.length && <div className={styles.v15Gallery}>
                  {selectedTopic.attachments.map(image => <button type="button" key={image.id} onClick={() => setExpandedImage(image)} aria-label={t("Enlarge image", "Ampliar imagen")}><Image src={image.url} alt={selectedTopic.title} width={1200} height={800} sizes="(max-width: 800px) 90vw, 700px" /></button>)}
                </div>}
                <p className={styles.v15Body}>{displayPart(selectedTopic.body, "topic-body", selectedTopic.id)}</p>
                {(isTranslated(selectedTopic.title, "topic-title", selectedTopic.id) || isTranslated(selectedTopic.body, "topic-body", selectedTopic.id)) && <button type="button" className={styles.translationToggle} onClick={() => toggleOriginal("topic", selectedTopic.id)}>{showOriginal[originalKey("topic", selectedTopic.id)] ? t("View translation", "Ver traducción") : t("Automatically translated · View original", "Traducido automáticamente · Ver original")}</button>}
                <section className={styles.v15Conversation} aria-label={t("Conversation", "Conversación")}>
                  <div className={styles.v15SectionHead}><h3>{t("Conversation", "Conversación")}</h3><span>{repliesLoading || repliesError ? "—" : replies.length} {t("REPLIES", "RESPUESTAS")}</span></div>
                  {repliesLoading && <p role="status">{t("Loading replies…", "Cargando respuestas…")}</p>}
                  {repliesError && <p role="alert">{t("Could not load replies.", "No se pudieron cargar las respuestas.")} <button type="button" className={styles.v15TextButton} onClick={() => setReloadReplies(n => n + 1)}>{t("Retry", "Reintentar")}</button></p>}
                  {!repliesLoading && !repliesError && replies.length === 0 && <p className={styles.v15Muted}>{t("Start the conversation. Share your thoughts.", "Inicia la conversación. Comparte tu opinión.")}</p>}
                  <div className={styles.replyList}>
                    {replies.map(reply => <article key={reply.id} className={reply.author?.role === "ADMIN" ? styles.adminReply : styles.reply}>
                      <div className={styles.v15ReplyMeta}><strong>{authorLabel(reply.author)}</strong><time dateTime={reply.createdAt}>{dateLabel(reply.createdAt)}</time></div>
                      <p>{displayPart(reply.body, "reply-body", reply.id)}</p>
                      {isTranslated(reply.body, "reply-body", reply.id) && <button type="button" className={styles.translationToggle} onClick={() => toggleOriginal("reply", reply.id)}>{showOriginal[originalKey("reply", reply.id)] ? t("View translation", "Ver traducción") : t("Automatically translated · View original", "Traducido automáticamente · Ver original")}</button>}
                    </article>)}
                  </div>
                  {selectedTopic.status === "OPEN" ? <div className={styles.replyComposer}>
                    <label className={styles.field}><span>{t("YOUR REPLY", "TU RESPUESTA")}</span><textarea value={replyText} onChange={event => setReplyText(event.target.value)} placeholder={t("Write your opinion…", "Escribe tu opinión…")} rows={4} maxLength={5000} disabled={replySending || loading} /></label>
                    <label className={styles.v15Consent}><input type="checkbox" checked={allowReplyTranslation} onChange={event => setAllowReplyTranslation(event.target.checked)} disabled={replySending || loading} /><span>{t("Allow translation of this reply using MyMemory (external service that may retain and share the text).", "Permito traducir esta respuesta mediante MyMemory (servicio externo que puede conservar y compartir el texto).")}</span></label>
                    {replyAuth ? <div className={styles.v15Auth}>
                      <h4>{t("Join the conversation", "Únete a la conversación")}</h4>
                      <p>{t("Sign in by email to publish. Your reply is saved in this window.", "Identifícate por correo para publicar. Tu respuesta se conserva en esta ventana.")}</p>
                      {authStep === "code" ? <><label className={styles.field}><span>{t("ACCESS CODE", "CÓDIGO DE ACCESO")}</span><input value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} /></label><button type="button" disabled={loading} onClick={verifyCode}>{t("VERIFY CODE", "VERIFICAR CÓDIGO")}</button><button type="button" disabled={loading} onClick={requestCode}>{t("RESEND CODE", "REENVIAR CÓDIGO")}</button></> : <><label className={styles.field}><span>EMAIL</span><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label><label className={styles.field}><span>{t("COMMUNITY NAME", "NOMBRE EN LA COMUNIDAD")}</span><input value={username} onChange={event => setUsername(event.target.value)} maxLength={40} autoComplete="username" /></label><button type="button" disabled={loading} onClick={requestCode}>{t("SEND CODE", "ENVIAR CÓDIGO")}</button></>}
                    </div> : <button type="button" className={styles.v15Primary} disabled={!replyText.trim() || replySending || repliesLoading || repliesError} onClick={sendReply}>{replySending ? t("SENDING…", "ENVIANDO…") : t("PUBLISH REPLY", "PUBLICAR RESPUESTA")}</button>}
                    {error && <p className={styles.authError} role="alert">{error}</p>}
                  </div> : <p className={styles.v15Muted}>{t("This conversation is closed.", "Esta conversación está cerrada.")}</p>}
                </section>
                {expandedImage && <div className={styles.v15Lightbox} onClick={() => setExpandedImage(null)}><button type="button" className={styles.closePanel} aria-label={t("Close image", "Cerrar imagen")} onClick={() => setExpandedImage(null)}>×</button><Image src={expandedImage.url} alt={selectedTopic.title} width={1600} height={1200} sizes="95vw" onClick={event => event.stopPropagation()} /></div>}
              </div>
            ) : !showComposer ? (
              <>
                <header className={styles.v15Header}>
                  <div className={styles.v15Toolbar}><span className={styles.v15Kicker}>VANMOTION / COMMUNITY</span><button type="button" className={styles.closePanel} onClick={closePanel} aria-label={t("Close", "Cerrar")}>×</button></div>
                  <h3>{categoryLabel(activeForum)}<span>.</span></h3>
                  <p>{content.intro[language]}</p>
                </header>
                <div className={styles.v15SectionHead}>
                  <h4>{t("Latest projects", "Últimas publicaciones")}</h4>
                  <button type="button" className={styles.v15Primary} onClick={() => { setShowComposer(true); setAuthStep("topic"); setError(""); }}>{t("+ PUBLISH PROJECT", "+ PUBLICAR PROYECTO")}</button>
                </div>
                {topicsError ? <p role="alert" className={styles.v15Muted}>{t("Could not load projects.", "No se pudieron cargar las publicaciones.")} <button className={styles.v15TextButton} onClick={() => setReloadTopics(n => n + 1)}>{t("Retry", "Reintentar")}</button></p> : !topicsLoaded ? <p className={styles.v15Muted} role="status">{t("Loading projects…", "Cargando publicaciones…")}</p> : realTopics.length === 0 ? <p className={styles.emptyForum}>{t("No projects published yet. Be the first to share yours.", "Aún no hay proyectos publicados. Sé el primero en compartir el tuyo.")}</p> : <div className={styles.v15Grid}>
                  {realTopics.map((topic, index) => <article key={topic.id} className={`${styles.v15Card} ${index === 0 ? styles.v15Featured : ""}`}>
                    {topic.attachments?.[0] && <button type="button" className={styles.v15Cover} onClick={() => openTopic(topic)} aria-label={displayPart(topic.title, "topic-title", topic.id)}><Image src={topic.attachments[0].url} alt={topic.title} width={1000} height={600} sizes="(max-width: 800px) 90vw, 550px" /></button>}
                    <div className={styles.v15CardContent}>
                      <div className={styles.v15Kicker}>{index === 0 ? t("LATEST PROJECT", "ÚLTIMA PUBLICACIÓN") : categoryLabel(topic.category)}</div>
                      <h4><button type="button" onClick={() => openTopic(topic)}>{displayPart(topic.title, "topic-title", topic.id)}</button></h4>
                      <p>{excerpt(displayPart(topic.body, "topic-body", topic.id))}</p>
                      <div className={styles.v15Meta}>{authorLabel(topic.author)} · {dateLabel(topic.createdAt)}</div>
                      {(isTranslated(topic.title, "topic-title", topic.id) || isTranslated(topic.body, "topic-body", topic.id)) && <button type="button" className={styles.translationToggle} onClick={() => toggleOriginal("topic", topic.id)}>{showOriginal[originalKey("topic", topic.id)] ? t("View translation", "Ver traducción") : t("Automatically translated · View original", "Traducido automáticamente · Ver original")}</button>}
                      <div className={styles.v15CardFoot}><button type="button" className={styles.v15TextButton} onClick={() => openTopic(topic)}>{t("READ & JOIN", "LEER Y PARTICIPAR")} →</button><button type="button" className={styles.v15TextButton} onClick={() => openTopic(topic)}>{topic._count?.replies ?? ""} {t("Replies", "Respuestas")}</button></div>
                    </div>
                  </article>)}
                </div>}
              </>
            ) : (
              <div
                className={
                  styles.composer
                }
              >
                <div
                  className={
                    styles.composerTop
                  }
                >
                  <div>
                    <span
                      className={
                        styles.forumPanelLabel
                      }
                    >
                      VANMOTION COMMUNITY
                    </span>

                    <h3>
                      {authStep ===
                      "topic"
                        ? t('SHARE YOUR PROJECT', 'COMPARTE TU PROYECTO')
                        : authStep ===
                            "identity"
                          ? t('JOIN COMMUNITY', 'ÚNETE A LA COMUNIDAD')
                          : authStep ===
                              "code"
                            ? t('CHECK YOUR EMAIL', 'REVISA TU CORREO')
                            : t('WELCOME', 'BIENVENIDO')}
                    </h3>
                  </div>

                  <button
                    type="button"
                    className={
                      styles.closePanel
                    }
                    onClick={() => {
                      if (
                        authStep ===
                        "topic"
                      ) {
                        resetComposer();
                      } else {
                        setAuthStep(
                          "topic",
                        );
                        setError("");
                      }
                    }}
                    aria-label={t('Back', 'Volver')}
                  >
                    ×
                  </button>
                </div>

                {authStep ===
                  "topic" && (
                  <>
                    <label
                      className={
                        styles.field
                      }
                    >
                      <span>{t("TITLE", "TÍTULO")}</span>

                      <input
                        type="text"
                        value={title}
                        onChange={(event) =>
                          setTitle(
                            event.target
                              .value,
                          )
                        }
                        placeholder={t('Give your topic a clear title', 'Pon un título claro a tu tema')}
                        maxLength={120}
                      />
                    </label>

                    <label
                      className={
                        styles.field
                      }
                    >
                      <span>
                        {t("MESSAGE", "MENSAJE")}
                      </span>

                      <textarea
                        rows={5}
                        value={message}
                        onChange={(event) =>
                          setMessage(
                            event.target
                              .value,
                          )
                        }
                        placeholder={t('Share your idea, project or question', 'Comparte tu idea, proyecto o pregunta')}
                        maxLength={5000}
                      />
                    </label>

                    <label style={{ display: "flex", gap: 9, alignItems: "flex-start", fontSize: 12, lineHeight: 1.5, cursor: "pointer" }}>
                      <input type="checkbox" checked={allowTopicTranslation}
                        onChange={(event) => setAllowTopicTranslation(event.target.checked)} />
                      <span>{t("Allow translation of this post with MyMemory (external service that may retain and share the text).", "Permito traducir esta publicación con MyMemory (servicio externo que puede conservar y compartir el texto).")}</span>
                    </label>
                    <div
                      className={
                        styles.imageUploader
                      }
                    >
                      <label>
                        <span>
                          {t("+ ADD IMAGE", "+ AÑADIR IMAGEN")}
                        </span>

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          hidden
                          onChange={(event) => {
                            const files = Array.from(
                              event.target.files || [],
                            ).slice(0, 5);

                            setImages((prev) =>
                              [
                                ...prev,
                                ...files,
                              ].slice(0, 5),
                            );
                          }}
                        />
                      </label>

                      {images.length > 0 && (
                        <>
                          <small>
                            {images.length} / 5 {t("IMAGES READY", "IMÁGENES LISTAS")}
                          </small>

                          <div
                            className={
                              styles.imagePreviewGrid
                            }
                          >
                            {images.map(
                              (image) => (
                                <img
                                  key={
                                    image.name
                                  }
                                  src={
                                    URL.createObjectURL(
                                      image,
                                    )
                                  }
                                  alt=""
                                />
                              ),
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <div
                      className={
                        styles.composerFoot
                      }
                    >
                      <span>
                        ACCOUNT REQUIRED
                        TO PUBLISH
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setError("");

                          if (
                            title
                              .trim()
                              .length <
                              3 ||
                            message
                              .trim()
                              .length <
                              3
                          ) {
                            setError(
                              t('Add a title and message first.', 'Primero añade un título y un mensaje.'),
                            );
                            return;
                          }

                          setAuthStep(
                            "identity",
                          );
                        }}
                      >
                        {t("CONTINUE", "CONTINUAR")}
                      </button>
                    </div>
                  </>
                )}

                {authStep ===
                  "identity" && (
                  <>
                    <label
                      className={
                        styles.field
                      }
                    >
                      <span>
                        EMAIL
                      </span>

                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) =>
                          setEmail(
                            event.target
                              .value,
                          )
                        }
                        placeholder="you@email.com"
                      />
                    </label>

                    <label
                      className={
                        styles.field
                      }
                    >
                      <span>
                        {t("COMMUNITY NAME", "NOMBRE EN LA COMUNIDAD")}
                      </span>

                      <input
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(event) =>
                          setUsername(
                            event.target
                              .value,
                          )
                        }
                        placeholder={t('How should we call you?', '¿Cómo quieres que te llamemos?')}
                        maxLength={40}
                      />
                    </label>

                    <div
                      className={
                        styles.composerFoot
                      }
                    >
                      <span>
                        NO PASSWORD
                        REQUIRED
                      </span>

                      <button
                        type="button"
                        onClick={
                          requestCode
                        }
                        disabled={loading}
                      >
                        {loading
                          ? t('SENDING...', 'ENVIANDO...')
                          : t('SEND CODE', 'ENVIAR CÓDIGO')}
                      </button>
                    </div>
                  </>
                )}

                {authStep ===
                  "code" && (
                  <>
                    <p
                      className={
                        styles.authMessage
                      }
                    >
                      {t("We sent a six-digit access code to", "Hemos enviado un código de acceso de seis cifras a")}{" "}
                      <strong>
                        {email}
                      </strong>
                      .
                    </p>

                    <label
                      className={`${styles.field} ${styles.codeField}`}
                    >
                      <span>
                        {t("ACCESS CODE", "CÓDIGO DE ACCESO")}
                      </span>

                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={code}
                        onChange={(event) =>
                          setCode(
                            event.target
                              .value.replace(
                                /\D/g,
                                "",
                              ),
                          )
                        }
                        placeholder="000000"
                        maxLength={6}
                      />
                    </label>

                    <div
                      className={
                        styles.composerFoot
                      }
                    >
                      <button
                        type="button"
                        className={
                          styles.secondaryAction
                        }
                        onClick={
                          requestCode
                        }
                        disabled={loading}
                      >
                        {t("SEND AGAIN", "REENVIAR")}
                      </button>

                      <button
                        type="button"
                        onClick={
                          verifyCode
                        }
                        disabled={loading}
                      >
                        {loading
                          ? t('VERIFYING...', 'VERIFICANDO...')
                          : t('VERIFY & CONTINUE', 'VERIFICAR Y CONTINUAR')}
                      </button>
                    </div>
                  </>
                )}

                {authStep ===
                  "authenticated" && (
                  <>
                    <div
                      className={
                        styles.authSuccess
                      }
                    >
                      <span>
                        {t("ACCESS CONFIRMED", "ACCESO CONFIRMADO")}
                      </span>

                      <p>
                        {t("You are now signed in to VANMOTION Community.", "Has iniciado sesión en la comunidad VANMOTION.")}
                      </p>

                      <small>
                        {t("Your topic is ready for the next step.", "Tu publicación está lista para el siguiente paso.")}
                      </small>
                    </div>

                    <div
                      className={
                        styles.composerFoot
                      }
                    >
                      <span>
                        {t("SESSION ACTIVE", "SESIÓN ACTIVA")}
                      </span>

                      <button
                        type="button"
                        onClick={async () => {
                          setError("");
                          setLoading(true);

                          try {
                            const uploadedImages: string[] = [];

                            for (const image of images) {
                              const formData = new FormData();
                              formData.append(
                                "file",
                                image,
                              );

                              const uploadResponse =
                                await fetch(
                                  "/api/community/upload",
                                  {
                                    method: "POST",
                                    body: formData,
                                  },
                                );

                              const uploadData =
                                await uploadResponse.json();

                              if (!uploadResponse.ok) {
                                throw new Error(
                                  uploadData.error ||
                                    t('Image upload failed', 'No se pudo subir la imagen'),
                                );
                              }

                              uploadedImages.push(
                                uploadData.url,
                              );
                            }

                            const response = await fetch(
                              "/api/community/topics",
                              {
                                method: "POST",
                                headers: {
                                  "Content-Type":
                                    "application/json",
                                },
                                body: JSON.stringify({
                                  category: activeForum,
                                  title,
                                  message,
                                  attachments: uploadedImages,
                                  allowAutoTranslation: allowTopicTranslation,
                                }),
                              },
                            );

                            const data =
                              await response.json();

                            if (!response.ok) {
                              throw new Error(
                                data.error ||
                                  t('Could not publish topic', 'No se pudo publicar el tema'),
                              );
                            }

                            if (!data.topic?.id) {
                              throw new Error("El servidor no confirmó el artículo.");
                            }

                            setTopics((previous) => [
                              data.topic as CommunityTopic,
                              ...previous.filter((item) => item.id !== data.topic.id),
                            ]);
                            setTopicsLoaded(true);
                            openTopic(data.topic as CommunityTopic);
                            setShowComposer(false);
                            setAuthStep("topic");
                            setError("");

                          } catch (error) {
                            setError(
                              error instanceof Error
                                ? error.message
                                : t('Could not publish topic', 'No se pudo publicar el tema'),
                            );
                          } finally {
                            setLoading(false);
                          }
                        }}
                        disabled={loading}
                      >
                        {loading
                          ? t('PUBLISHING...', 'PUBLICANDO...')
                          : t('PUBLISH NEXT', 'PUBLICAR AHORA')}
                      </button>
                    </div>
                  </>
                )}

                {error && (
                  <p
                    className={
                      styles.authError
                    }
                  >
                    {error}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
