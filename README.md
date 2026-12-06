# Markdown Workbench

Markdown Workbench is a local-first desktop app for creating, editing, and rendering `.md` files side by side: markdown source on the left, the rendered output on the right. It is built for turning working notes, implementation plans, UI specs, and agent handoff docs into plain markdown files that live on your machine.

The project also includes a small marketing website for Markdown Workbench, while the Electron app keeps its own renderer entry so the product UI and website UI stay separate.

## Product Demos

### Markdown beside its rendered output

![Markdown source beside its rendered preview](src/assets/readme-editor.gif)

### Sync scrolling between source and preview

![Sync scrolling demo](src/assets/readme-sync-scroll.gif)

### Local markdown library workflow

![Local markdown library workflow demo](src/assets/readme-new-file.gif)

## What It Does

- Keeps a local `markdown-files/` library of user-created `.md` documents.
- Lists saved files by recent activity, titled by their first `#` heading (or frontmatter `title:`), and restores the last opened document.
- Provides a split markdown editor and live rendered preview (GitHub-flavored markdown: tables, task lists, fenced code, blockquotes).
- Supports editor-only, preview-only, and split-pane modes.
- Updates the preview without reloading the iframe on every keystroke.
- Autosaves changes back to disk with a configurable delay.
- Adds optional sync scrolling between the source pane and preview pane.
- Creates, renames, deletes, reveals, and opens markdown files through Electron IPC.
- Includes slash snippets for plans, prototypes, requirements, tables, decisions, code blocks, and common markdown blocks.
- Continues bulleted, numbered, and task lists when you press Enter.
- Provides a command palette for file navigation, view modes, save actions, copy actions, and preferences.

## Common Uses

- Draft implementation plans as markdown documents that agents can consume directly.
- Write lightweight UI specs with acceptance criteria and task lists.
- Keep local project notes in durable, portable `.md` files instead of a hosted document system.
- Preview how a README or doc will render while editing the source.
- Create agent briefs where the file path and full document content can be copied together.
- Maintain a small local library of reusable specs, plans, and notes.

## Project Structure

```text
src/main.tsx        # Electron app renderer
src/styles.css      # Electron app styling
src/app.html        # Electron app entry page
src/website.tsx     # Marketing website renderer
src/website.css     # Marketing website styling
src/index.html      # Marketing website entry page
main.js             # Electron main process
preload.js          # Electron preload API bridge
markdown-files/     # Local markdown document library
```

The Vite build emits both entries:

```text
dist/renderer/app.html      # Loaded by Electron
dist/renderer/index.html    # Marketing website
```

## Tech Stack

- Electron 41 for the desktop shell.
- React 19 + Vite for renderer builds.
- marked for GitHub-flavored markdown rendering.
- Tailwind CSS 4 with local shadcn-style sidebar primitives.
- Geist and Geist Mono variable fonts.
- Lucide React icons.

## Running The App

```sh
npm install
npm start
```

`npm start` builds the renderers into `dist/renderer/` and launches Electron against `dist/renderer/app.html`.

## Building

```sh
npm run build
```

This builds both the desktop app entry and the marketing website entry.

## Runtime State

These files are generated locally and ignored by Git:

```text
markdown-files/*.md       # Local markdown documents edited by the app
dist/                     # Built renderer output
```

The `markdown-files/` directory is kept in Git with `.gitkeep` so the app has an obvious local library location.
