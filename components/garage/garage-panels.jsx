"use client";

import { useRef } from "react";
import Link from "next/link";
import { personalInfo, stats, skills } from "@/data/about";
import { projects } from "@/data/projects";
import { achievements, experiences, education } from "@/data/experience";
import { siteConfig } from "@/data/site-config";
import { CV_PATH } from "@/data/garage-scenes";

/* ───────────────────────── Home — pintu masuk ───────────────────────── */
export function HomePanel({ onGo }) {
  return (
    <>
      <p className="gp-kicker">
        <span className="gp-dot" aria-hidden="true" />
        {personalInfo.availabilityLabel}
      </p>
      <h1 className="gp-title gp-title--xl">
        Hi, I&apos;m {personalInfo.nickname}.
        <span className="gp-title__sub">Welcome to my garage.</span>
      </h1>
      <p className="gp-lead">
        {personalInfo.roles.join(", ").replace(/, ([^,]*)$/, " & $1")} — building
        digital experiences where technology, creativity, and communication meet.
      </p>
      <div className="gp-actions">
        <button type="button" className="gp-btn gp-btn--primary" onClick={() => onGo("show")}>
          Take a look around
        </button>
        <a className="gp-btn" href={CV_PATH} download>
          Download CV
        </a>
      </div>
      <p className="gp-hint">Tip: use the tabs above, or the ← → keys, to move around.</p>
    </>
  );
}

/* ───────────────────────── Show — rak ───────────────────────── */
export function ShowPanel({ onPlay }) {
  return (
    <>
      <h2 className="gp-title">On the shelf</h2>
      <p className="gp-lead">
        Competitions, events, and short films collected along the way.
      </p>

      <button type="button" className="gp-btn gp-btn--primary gp-btn--block" onClick={onPlay}>
        ▶ Play cinematic trailer
      </button>

      <ul className="gp-grid" role="list">
        {achievements.map((a) => (
          <li key={a.id ?? a.title} className="gp-polaroid">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.image} alt="" loading="lazy" decoding="async" />
            <p className="gp-polaroid__title">{a.title}</p>
            <p className="gp-polaroid__meta">{a.year}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ───────────────────────── Projects — meja kerja ───────────────────────── */
export function ProjectsPanel() {
  return (
    <>
      <h2 className="gp-title">Built on this bench</h2>
      <p className="gp-lead">{projects.length} projects, from portfolios to learning platforms.</p>

      <ul className="gp-list" role="list">
        {projects.map((p) => (
          <li key={p.id} className="gp-project">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="gp-project__img" src={p.image} alt="" loading="lazy" decoding="async" />
            <div className="gp-project__body">
              <h3 className="gp-project__title">{p.title}</h3>
              <p className="gp-project__meta">{p.year} · {p.role}</p>
              <ul className="gp-tags" role="list">
                {p.tags.slice(0, 4).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="gp-links">
                <Link href={`/projects/${p.slug}`}>Case study</Link>
                {p.liveUrl && (
                  <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">Live site</a>
                )}
                {p.repoUrl && (
                  <a href={p.repoUrl} target="_blank" rel="noopener noreferrer">Source</a>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ───────────────────────── About — papan gabus ───────────────────────── */
export function AboutPanel() {
  return (
    <>
      <h2 className="gp-title">The person behind the garage</h2>
      <p className="gp-lead">{personalInfo.bio}</p>
      <p className="gp-meta">Based in {personalInfo.location}</p>

      <ul className="gp-stats" role="list">
        {stats.map((s) => (
          <li key={s.label}>
            <strong>{s.value}{s.suffix}</strong>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>

      <div className="gp-notes">
        {skills.map((group, i) => (
          <section key={group.category} className="gp-note" style={{ "--tilt": `${[-1.2, 0.9, 0.6, -0.8][i % 4]}deg` }}>
            <h3>{group.category}</h3>
            <p>{group.items.join(", ")}</p>
          </section>
        ))}
      </div>
    </>
  );
}

/* ───────────────────────── Resume — clipboard ───────────────────────── */
export function ResumePanel() {
  const { social } = siteConfig;
  return (
    <>
      <h2 className="gp-title">Resume</h2>

      <div className="gp-actions">
        <a className="gp-btn gp-btn--primary" href={CV_PATH} download>Download CV (PDF)</a>
        <a className="gp-btn" href={`mailto:${social.email}`}>Email me</a>
      </div>

      <h3 className="gp-sub">Experience</h3>
      <ul className="gp-timeline" role="list">
        {experiences.map((e) => (
          <li key={e.id}>
            <p className="gp-timeline__what">{e.position}</p>
            <p className="gp-timeline__where">{e.company} · {e.period}</p>
          </li>
        ))}
      </ul>

      <h3 className="gp-sub">Education</h3>
      <ul className="gp-timeline" role="list">
        {education.map((e) => (
          <li key={e.id}>
            <p className="gp-timeline__what">{e.degree}</p>
            <p className="gp-timeline__where">{e.institution} · {e.period}</p>
          </li>
        ))}
      </ul>

      <h3 className="gp-sub">Find me online</h3>
      <p className="gp-links">
        <a href={social.github}    target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href={social.linkedin}  target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={social.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
      </p>
    </>
  );
}

/* ───────────────────────── Trailer dialog ───────────────────────── */
export function TrailerDialog({ open, onClose }) {
  const ref = useRef(null);
  return (
    <dialog
      ref={(el) => {
        ref.current = el;
        if (!el) return;
        if (open && !el.open) el.showModal();
        if (!open && el.open) el.close();
      }}
      className="gp-dialog"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-label="Cinematic trailer"
    >
      <div className="gp-dialog__box">
        <button type="button" className="gp-btn gp-dialog__close" onClick={onClose}>Close</button>
        {open && (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video src="/images/video/cinematictrailvideo.mp4" controls autoPlay playsInline preload="none" />
        )}
      </div>
    </dialog>
  );
}
