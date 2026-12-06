"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap } from "@/animations/gsap-config";
import { garageScenes } from "@/data/garage-scenes";
import { HomePanel, ShowPanel, ProjectsPanel, AboutPanel, ResumePanel, TrailerDialog } from "./garage-panels";
import "./garage.css";

/* Three.js hanya dimuat di browser */
const GarageCanvas = dynamic(() => import("./garage-canvas"), { ssr: false });

const M = 32;        // sama dengan --gp-margin (desktop)
const NAV_H = 96;    // tinggi navbar + dock di mobile
const ids = garageScenes.map((s) => s.id);
const indexFromHash = () => {
  if (typeof window === "undefined") return 0;
  const i = ids.indexOf(window.location.hash.replace("#", ""));
  return i === -1 ? 0 : i;
};

export default function GarageExperience() {
  const [active, setActive]       = useState(0);
  const [progress, setProgress]   = useState(0);
  const [ready, setReady]         = useState(false);
  const [failed, setFailed]       = useState(false);
  const [reduced, setReduced]     = useState(false);
  const [hidden, setHidden]       = useState(false);   // sembunyikan kartu → lihat ruangan
  const [trailer, setTrailer]     = useState(false);
  const [framing, setFraming]     = useState({ ox: 0, oy: 0 });
  const [shown, setShown]         = useState(0);        // konten kartu yang sedang tampil

  const panelRef = useRef(null);
  const sceneId  = garageScenes[active].id;

  /* ── preferensi gerak & hash awal ── */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = (e) => setReduced(e.matches);
    mq.addEventListener("change", onMq);

    const i = indexFromHash();
    setActive(i);
    setShown(i);
    const onHash = () => { const n = indexFromHash(); setActive(n); setHidden(false); };
    window.addEventListener("hashchange", onHash);
    return () => {
      mq.removeEventListener("change", onMq);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  /* ── navigasi ── */
  const goTo = useCallback((target) => {
    const i = typeof target === "number" ? target : ids.indexOf(target);
    if (i < 0) return;
    setActive(i);
    setHidden(false);
    window.history.replaceState(null, "", `#${ids[i]}`);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest?.("dialog[open], input, textarea")) return;
      if (e.key === "ArrowRight") goTo((active + 1) % ids.length);
      else if (e.key === "ArrowLeft") goTo((active - 1 + ids.length) % ids.length);
      else if (/^[1-9]$/.test(e.key) && Number(e.key) <= ids.length) goTo(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, goTo]);

  /* ── ganti isi kartu: keluar cepat → masuk setelah kamera hampir tiba ── */
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !ready) { setShown(active); return; }
    if (reduced) { setShown(active); return; }
    if (shown === active) return;

    gsap.killTweensOf(panel);
    gsap.to(panel, {
      opacity: 0, y: 14, duration: 0.25, ease: "power2.in",
      onComplete: () => {
        setShown(active);
        panel.scrollTop = 0;
        gsap.fromTo(panel,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", delay: 0.85 });
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ready, reduced]);

  /* ── hitung framing: geser objek 3D ke area yang tidak tertutup kartu ── */
  const computeFraming = useCallback(() => {
    const panel = panelRef.current;
    if (!panel || hidden) return setFraming({ ox: 0, oy: 0 });
    const W = window.innerWidth, H = window.innerHeight;
    if (W >= 768) {
      const side  = garageScenes[active].panel;
      const width = panel.offsetWidth;
      const center = side === "left"
        ? (M + width + W) / 2
        : (W - M - width) / 2;
      setFraming({ ox: (center - W / 2) / W, oy: 0 });
    } else {
      const sheetTop = H - M - panel.offsetHeight;
      const center = (NAV_H + sheetTop) / 2;
      setFraming({ ox: 0, oy: (center - H / 2) / H });
    }
  }, [active, hidden]);

  useLayoutEffect(() => { computeFraming(); }, [computeFraming, shown]);
  useEffect(() => {
    window.addEventListener("resize", computeFraming);
    return () => window.removeEventListener("resize", computeFraming);
  }, [computeFraming]);

  const panelSide = garageScenes[shown].panel;

  const content = useMemo(() => {
    switch (garageScenes[shown].id) {
      case "home":     return <HomePanel onGo={goTo} />;
      case "show":     return <ShowPanel onPlay={() => setTrailer(true)} />;
      case "projects": return <ProjectsPanel />;
      case "about":    return <AboutPanel />;
      case "resume":   return <ResumePanel />;
      default:         return null;
    }
  }, [shown, goTo]);

  return (
    <div className="garage-root" data-failed={failed || undefined} data-ready={ready || undefined}>
      <GarageCanvas
        scenes={garageScenes}
        activeIndex={active}
        framing={framing}
        reducedMotion={reduced}
        onProgress={setProgress}
        onReady={() => setReady(true)}
        onError={() => { setFailed(true); setReady(true); }}
      />

      {/* ── Navbar ── */}
      <header className="garage-nav">
        <a href="#home" className="garage-nav__logo" onClick={(e) => { e.preventDefault(); goTo(0); }} aria-label="Alif — back to the entrance">
          Alif<span aria-hidden="true">.</span>
        </a>
        <nav aria-label="Main navigation">
          <ul role="list">
            {garageScenes.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="garage-tab"
                  aria-current={i === active ? "page" : undefined}
                  onClick={(e) => { e.preventDefault(); goTo(i); }}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* ── Kartu konten ── */}
      <main
        id="main-content"
        tabIndex={-1}
        className="garage-main"
        data-side={panelSide}
        data-hidden={hidden || undefined}
      >
        <section
          ref={panelRef}
          className="garage-panel"
          aria-label={garageScenes[shown].label}
          aria-live="polite"
        >
          {content}
        </section>
      </main>

      <div className="garage-dock" data-side={panelSide === "left" ? "right" : "left"}>
        <p className="garage-spot" aria-hidden="true">{garageScenes[active].spot}</p>
        <button
          type="button"
          className="gp-btn"
          aria-pressed={hidden}
          onClick={() => setHidden((v) => !v)}
        >
          {hidden ? "Show card" : "Look around"}
        </button>
      </div>

      {failed && (
        <p className="garage-note-fallback" role="status">
          The 3D view isn&apos;t available on this device — the content still works.
        </p>
      )}

      <TrailerDialog open={trailer} onClose={() => setTrailer(false)} />

      {/* ── Loading: pintu garasi yang menggulung naik ── */}
      <div className="garage-door" data-open={ready || undefined} aria-hidden={ready}>
        <div className="garage-door__label" role="status">
          <span className="garage-door__title">Opening the garage…</span>
          <span className="garage-door__bar"><i style={{ transform: `scaleX(${progress})` }} /></span>
          <span className="garage-door__pct">{Math.round(progress * 100)}%</span>
        </div>
      </div>
    </div>
  );
}
