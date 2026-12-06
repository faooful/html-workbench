import * as React from "react"
import { createRoot } from "react-dom/client"
import { ArrowUpRight, GitBranch, Sparkles } from "lucide-react"

import editorVideo from "./assets/markdown-workbench-editor.mp4"
import newFileVideo from "./assets/markdown-workbench-new-file.mp4"
import syncScrollVideo from "./assets/markdown-workbench-sync-scroll.mp4"
import "./website.css"

const features = [
  ["Local", "markdown files stay on your machine"],
  ["Instant render", "preview updates as you type"],
  ["Agent ready", "copy the file path and full brief"],
  ["Plain text", "portable .md files, readable anywhere"],
  ["Slash snippets", "plans, prototypes, tables and notes"],
]

function App() {
  return (
    <main className="site-shell">
      <section className="copy-panel">
        <header className="site-nav">
          <a className="brand-mark" href="/" aria-label="md.workbench home">
            <span>md.workbench</span>
          </a>
          <nav aria-label="Primary navigation">
            <a className="github-link" href="https://github.com/faooful/html-workbench" target="_blank" rel="noreferrer">
              <GitBranch size={18} />
              GitHub
            </a>
          </nav>
        </header>

        <div className="hero-copy">
          <h1>Fast local app for rendering your workspace markdown files</h1>
          <p className="promise">Free and local-first. Your markdown stays with you.</p>
        </div>

        <div className="feature-list" aria-label="Product features">
          {features.map(([lead, detail]) => (
            <p key={lead}>
              <strong>{lead}</strong>
              <span>{detail}</span>
            </p>
          ))}
        </div>
      </section>

      <section className="screens-panel" aria-label="Markdown Workbench product screenshots">
        <div className="screen-band first">
          <video className="product-media" src={editorVideo} autoPlay loop muted playsInline preload="auto" aria-label="Markdown editor updating a live rendered preview" />
        </div>
        <div className="screen-band second">
          <video className="product-media" src={syncScrollVideo} autoPlay loop muted playsInline preload="auto" aria-label="Markdown editor and rendered preview scrolling in sync" />
        </div>
        <div className="screen-band third">
          <video className="product-media" src={newFileVideo} autoPlay loop muted playsInline preload="auto" aria-label="Creating a new local markdown file" />
        </div>
      </section>

      <a className="updates-chip" id="updates" href="#download">
        <Sparkles size={15} />
        Markdown Workbench desktop preview
        <ArrowUpRight size={15} />
      </a>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
