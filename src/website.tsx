import * as React from "react"
import { createRoot } from "react-dom/client"
import { ArrowUpRight, GitBranch, PenLine, Sparkles } from "lucide-react"

import editorVideo from "./assets/markdown-workbench-editor.mp4"
import importVideo from "./assets/markdown-workbench-import.mp4"
import syncScrollVideo from "./assets/markdown-workbench-sync-scroll.mp4"
import "./website.css"

const features = [
  ["Live preview", "rendered output updates as you type"],
  ["Import anything", "drop your own .md files straight in"],
  ["Export", "download .md or .html, or print to PDF"],
  ["Local-first", "saved in your browser or as files on your Mac"],
  ["Slash snippets", "plans, specs, tables and decisions"],
  ["Agent ready", "copy the file path and full brief"],
]

function App() {
  return (
    <main className="site-shell">
      <section className="copy-panel">
        <header className="site-nav">
          <a className="brand-mark" href="./" aria-label="md.workbench home">
            <span>md.workbench</span>
          </a>
          <nav aria-label="Primary navigation">
            <a className="github-link" href="https://github.com/faooful/html-workbench" target="_blank" rel="noreferrer">
              <GitBranch size={18} />
              GitHub
            </a>
          </nav>
        </header>

        <div className="copy-main">
          <div className="hero-copy">
            <h1>Write markdown beside its rendered output</h1>
            <p className="promise">Free, no sign-up, local-first. Use it in your browser or as a desktop app.</p>
            <div className="hero-actions">
              <a className="cta primary" href="./app.html">
                <PenLine size={18} />
                Open the web editor
              </a>
              <a className="cta" href="https://github.com/faooful/html-workbench#running-the-app" target="_blank" rel="noreferrer">
                Get the desktop app
                <ArrowUpRight size={17} />
              </a>
            </div>
          </div>

          <div className="feature-list" aria-label="Product features">
            {features.map(([lead, detail]) => (
              <p key={lead}>
                <strong>{lead}</strong>
                <span>{detail}</span>
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="screens-panel" aria-label="Markdown Workbench product screenshots">
        <figure className="screen-card">
          <video className="product-media" src={editorVideo} autoPlay loop muted playsInline preload="auto" aria-label="Markdown editor updating a live rendered preview" />
          <figcaption>Write markdown and watch it render as you type</figcaption>
        </figure>
        <figure className="screen-card">
          <video className="product-media" src={importVideo} autoPlay loop muted playsInline preload="auto" aria-label="Dropping markdown files in to import them, then exporting" />
          <figcaption>Drop in your own .md files, then export to .md, .html or PDF</figcaption>
        </figure>
        <figure className="screen-card">
          <video className="product-media" src={syncScrollVideo} autoPlay loop muted playsInline preload="auto" aria-label="Markdown editor and rendered preview scrolling in sync" />
          <figcaption>Source and preview scroll together</figcaption>
        </figure>
      </section>

      <a className="updates-chip" id="updates" href="./app.html">
        <Sparkles size={15} />
        New: import, export and a web version
        <ArrowUpRight size={15} />
      </a>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
