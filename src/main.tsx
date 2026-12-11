import * as React from "react"
import { createRoot } from "react-dom/client"
import { marked } from "marked"
import { Code2, Copy, ExternalLink, FileText, FileUp, LayoutPanelTop, Menu, Moon, MoreHorizontal, Pencil, Plus, Save, Search, Sun, Trash2 } from "lucide-react"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupHeading,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "./components/ui/command"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "./components/ui/sidebar"
import { cn } from "./lib/utils"
import "./styles.css"

type MarkdownFile = {
  name: string
  path: string
  mtime: number
  size: number
  title?: string | null
}

type MarkdownAPI = {
  listMarkdownFiles: (dirPath?: string | null) => Promise<MarkdownFile[]>
  readFile: (filePath: string) => Promise<string | null>
  writeFile: (filePath: string, content: string) => Promise<boolean>
  openExternally: (filePath: string) => Promise<unknown>
  revealInFinder: (filePath: string) => Promise<unknown>
  getWatchDir: () => Promise<string | null>
  setWatchDir: (dirPath: string) => Promise<boolean>
  chooseDirectory: () => Promise<string | null>
  createMarkdownFile: (dirPath: string | null, title: string) => Promise<{ name: string; path: string } | null>
  deleteMarkdownFile: (filePath: string) => Promise<boolean>
  renameMarkdownFile: (oldPath: string, newName: string) => Promise<string | null>
  importMarkdownFiles: (filePaths?: string[]) => Promise<{ name: string; path: string }[]>
  getPathForFile: (file: File) => string
}

declare global {
  interface Window {
    markdownAPI?: MarkdownAPI
  }
}

const AUTOSAVE_DELAYS = [1000, 3000, 5000, 10000]
const PREF_KEY = "markdownWorkbenchPrefs"
const MARKDOWN_EXTENSION = /\.(md|markdown)$/i
const LIST_PREFIX = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?/
const PLAN_SNIPPET = `# Plan Title

## Goal

Describe the outcome this work should achieve.

## Context

Capture the current state, constraints, and relevant background.

## Requirements

- Requirement one
- Requirement two

## Prototype

> Sketch the UI state or flow the implementing agent should understand.

## Implementation Notes

Call out important files, data flow, edge cases, or sequencing.

## Acceptance Criteria

- [ ] Expected behavior is verifiable.
- [ ] Relevant checks pass.

## Open Questions

- Question to resolve before implementation.
`
const PROTOTYPE_SNIPPET = `## Prototype

> **Prototype state:** describe the UI state the implementing agent should understand.
>
> - Primary action: what it does
> - Empty, loading, and error states
`
const SLASH_COMMANDS = [
  { key: "plan", label: "Agent plan scaffold", aliases: ["brief", "handoff", "spec"], snippet: PLAN_SNIPPET },
  { key: "prototype", label: "Prototype block", aliases: ["proto", "mockup"], snippet: PROTOTYPE_SNIPPET },
  { key: "requirements", label: "Requirements section", aliases: ["reqs"], snippet: "## Requirements\n\n- Requirement one\n" },
  { key: "acceptance", label: "Acceptance criteria", aliases: ["criteria", "done"], snippet: "## Acceptance Criteria\n\n- [ ] Expected behavior is verifiable.\n" },
  { key: "questions", label: "Open questions", aliases: ["open"], snippet: "## Open Questions\n\n- Question to resolve.\n" },
  { key: "notes", label: "Implementation notes", aliases: ["implementation"], snippet: "## Implementation Notes\n\nImportant implementation context.\n" },
  { key: "decision", label: "Decision record", aliases: ["adr", "choice"], snippet: "## Decision\n\n**Decision:** Chosen approach.\n\n**Reason:** Why this is the right tradeoff.\n" },
  { key: "todo", label: "Todo list", aliases: ["tasks", "checklist"], snippet: "## Todo\n\n- [ ] Task one\n- [ ] Task two\n" },
  { key: "h1", label: "Heading 1", aliases: ["heading", "title"], snippet: "# Heading" },
  { key: "h2", label: "Heading 2", aliases: ["subheading"], snippet: "## Heading" },
  { key: "h3", label: "Heading 3", aliases: ["minor"], snippet: "### Heading" },
  { key: "ul", label: "Bulleted list", aliases: ["list", "unordered"], snippet: "- First item\n- Second item" },
  { key: "ol", label: "Numbered list", aliases: ["ordered"], snippet: "1. First item\n2. Second item" },
  { key: "quote", label: "Quote", aliases: ["blockquote"], snippet: "> Quote text" },
  { key: "code", label: "Code block", aliases: ["fence", "snippet"], snippet: "```ts\n// code\n```" },
  { key: "table", label: "Table", aliases: ["grid"], snippet: "| Column | Column |\n| --- | --- |\n| Value | Value |" },
  { key: "image", label: "Image", aliases: ["img", "picture"], snippet: "![Alt text](image.png)" },
  { key: "link", label: "Link", aliases: ["url", "href"], snippet: "[Link text](https://example.com)" },
  { key: "divider", label: "Divider", aliases: ["hr", "rule"], snippet: "---" },
  { key: "callout", label: "Callout", aliases: ["note", "tip"], snippet: "> **Note:** Something worth calling out." },
]

type SlashCommand = (typeof SLASH_COMMANDS)[number]
type PaletteGroup = "Files" | "Actions" | "View"
type PaletteItem = {
  id: string
  group: PaletteGroup
  label: string
  detail: string
  keywords: string[]
  shortcut?: string
  icon: React.ReactNode
  run: () => void | Promise<unknown>
}

const sampleFiles: MarkdownFile[] = [
  { name: "checkout-spec.md", path: "/mock/checkout-spec.md", mtime: Date.now() - 5 * 60_000, size: 800, title: "Checkout Flow Spec" },
  { name: "api-latency-report.md", path: "/mock/api-latency-report.md", mtime: Date.now() - 2 * 60 * 60_000, size: 900, title: "API Latency Report" },
  { name: "onboarding-design.md", path: "/mock/onboarding-design.md", mtime: Date.now() - 24 * 60 * 60_000, size: 1000, title: "Onboarding Design" },
]

const sampleContent = `# Checkout Flow Spec

This document describes the checkout flow for the **v2 redesign**.

## States

1. Cart
2. Address
3. Payment
4. Confirmation

## Requirements

- [x] Guest checkout without an account
- [ ] Saved addresses for signed-in users
- [ ] Apple Pay and card payments

## Error handling

| Step | Failure | Recovery |
| --- | --- | --- |
| Address | Invalid postcode | Inline message, keep the form |
| Payment | Card declined | Offer another method |

> **Note:** keep every step on one screen on mobile.

\`\`\`ts
type CheckoutStep = "cart" | "address" | "payment" | "confirmation"
\`\`\`
`

function stripMarkdownExtension(name: string) {
  return name.replace(MARKDOWN_EXTENSION, "")
}

function ensureApi(): MarkdownAPI {
  if (window.markdownAPI) return window.markdownAPI
  let files = [...sampleFiles]
  const contents = new Map(files.map(file => [file.path, sampleContent.replace("Checkout Flow Spec", file.title || "Untitled")]))
  return {
    async listMarkdownFiles() {
      return files
    },
    async readFile(filePath) {
      return contents.get(filePath) ?? sampleContent
    },
    async writeFile(filePath, content) {
      contents.set(filePath, content)
      files = files.map(file => file.path === filePath ? { ...file, mtime: Date.now(), title: inferTitle(content) } : file)
      return true
    },
    async openExternally() {
      return true
    },
    async revealInFinder() {
      return true
    },
    async getWatchDir() {
      return "/mock"
    },
    async setWatchDir() {
      return true
    },
    async chooseDirectory() {
      return "/mock"
    },
    async createMarkdownFile(_dirPath, title) {
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "untitled"
      const file = { name: `${slug}.md`, path: `/mock/${slug}.md`, mtime: Date.now(), size: 0, title }
      files = [file, ...files]
      contents.set(file.path, `# ${title}\n\nStart writing here.\n`)
      return file
    },
    async deleteMarkdownFile(filePath) {
      files = files.filter(file => file.path !== filePath)
      return true
    },
    async renameMarkdownFile(oldPath, newName) {
      const nextPath = oldPath.replace(/[^/]+$/, MARKDOWN_EXTENSION.test(newName) ? newName : `${newName}.md`)
      files = files.map(file => file.path === oldPath ? { ...file, path: nextPath, name: nextPath.split("/").pop() || newName } : file)
      contents.set(nextPath, contents.get(oldPath) || "")
      contents.delete(oldPath)
      return nextPath
    },
    async importMarkdownFiles() {
      return []
    },
    getPathForFile(file) {
      return file.name
    },
  }
}

function getPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) || "{}")
  } catch {
    return {}
  }
}

function setPrefs(next: Record<string, unknown>) {
  localStorage.setItem(PREF_KEY, JSON.stringify({ ...getPrefs(), ...next }))
}

function relativeTime(ms: number) {
  const d = Date.now() - ms
  if (d < 60_000) return "now"
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m ago`
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)}h ago`
  return `${Math.floor(d / 86_400_000)}d ago`
}

function inferTitle(content: string) {
  const frontmatterTitle = content.match(/^---\s*\n[\s\S]*?^title:\s*["']?(.+?)["']?\s*$[\s\S]*?\n---/m)?.[1]
  const heading = content.match(/^#\s+(.+?)\s*#*\s*$/m)?.[1]
  const firstLine = content.split("\n").find(line => line.trim())
  return (frontmatterTitle || heading || firstLine || "Untitled").replace(/[#*_`>[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 64)
}

function stripFrontmatter(content: string) {
  return content.replace(/^---\s*\n[\s\S]*?\n---\s*(\n|$)/, "")
}

function previewStyle(theme: string) {
  const dark = theme === "dark"
  const bg = dark ? "#151515" : "#f7f7f4"
  const fg = dark ? "#f4f4f2" : "#1f1f1d"
  const muted = dark ? "#a3a39e" : "#5c5c57"
  const heading = dark ? "#ffffff" : "#181816"
  const border = dark ? "#2e2e2c" : "#deded8"
  const surface = dark ? "#1f1f1d" : "#efefe9"
  return `<style data-markdown-workbench-preview>
*,*::before,*::after{box-sizing:border-box}
html,body{background:${bg};color:${fg};font:16px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
body{margin:0;padding:40px 44px 80px}
.markdown-body{max-width:760px}
h1,h2,h3,h4,h5,h6{color:${heading};font-weight:750;line-height:1.25;letter-spacing:-0.02em;margin:1.6em 0 0.6em}
h1{font-size:2em;margin-top:0}h2{font-size:1.45em;padding-bottom:0.3em;border-bottom:1px solid ${border}}h3{font-size:1.2em}
p,li,td,th{color:${fg}}p,ul,ol,blockquote,table,pre{margin:0 0 1em}
a{color:#ff6d3a}
ul,ol{padding-left:1.6em}li+li{margin-top:0.25em}
li:has(> input[type=checkbox]){list-style:none;margin-left:-1.4em}
input[type=checkbox]{margin:0 0.5em 0 0;accent-color:#ff6d3a}
blockquote{margin-left:0;padding:0.6em 1em;border-left:3px solid #ff6d3a;background:${surface};border-radius:0 8px 8px 0;color:${muted}}
blockquote p:last-child{margin-bottom:0}
code{font-family:"Geist Mono Variable",ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.88em;background:${surface};border:1px solid ${border};border-radius:5px;padding:0.1em 0.35em}
pre{background:${surface};border:1px solid ${border};border-radius:10px;padding:14px 16px;overflow:auto}
pre code{background:none;border:0;padding:0;font-size:0.85em}
table{border-collapse:collapse;display:block;overflow:auto}th,td{border:1px solid ${border};padding:8px 12px;text-align:left}th{background:${surface}}
hr{border:0;border-top:1px solid ${border};margin:2em 0}
img{max-width:100%;border-radius:8px}
</style>`
}

function buildPreviewSrcdoc(content: string, theme: string) {
  const body = marked.parse(stripFrontmatter(content), { async: false, gfm: true }) as string
  return `<!DOCTYPE html><html><head>${previewStyle(theme)}</head><body><article class="markdown-body">${body}</article></body></html>`
}

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

function paletteItemMatches(item: PaletteItem, query: string) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return true
  const haystack = normalizeSearch([item.group, item.label, item.detail, ...item.keywords].join(" "))
  return terms.every(term => haystack.includes(term))
}

function App() {
  const api = React.useMemo(() => ensureApi(), [])
  const prefs = React.useMemo(() => getPrefs(), [])
  const [theme, setThemeState] = React.useState<string>(prefs.theme || "dark")
  const [paneMode, setPaneMode] = React.useState<"split" | "editor" | "preview">("split")
  const [railHidden, setRailHidden] = React.useState(false)
  const [files, setFiles] = React.useState<MarkdownFile[]>([])
  const [watchDir, setWatchDir] = React.useState<string | null>(null)
  const [activePath, setActivePath] = React.useState<string | null>(prefs.lastFilePath || null)
  const [content, setContent] = React.useState("")
  const [dirty, setDirty] = React.useState(false)
  const [saveLabel, setSaveLabel] = React.useState("Ready")
  const [autosave, setAutosave] = React.useState(prefs.autosaveEnabled !== false)
  const [autosaveDelay, setAutosaveDelay] = React.useState<number>(prefs.autosaveDelayMs || 1000)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [paletteQuery, setPaletteQuery] = React.useState("")
  const [paletteIndex, setPaletteIndex] = React.useState(0)
  const [newOpen, setNewOpen] = React.useState(false)
  const [newTitle, setNewTitle] = React.useState("")
  const [toast, setToast] = React.useState("")
  const [dropActive, setDropActive] = React.useState(false)
  const [syncScroll, setSyncScroll] = React.useState(prefs.syncScrollEnabled !== false)
  const [slash, setSlash] = React.useState<{ open: boolean; start: number; index: number; items: SlashCommand[] }>({ open: false, start: -1, index: 0, items: [] })
  const slashRef = React.useRef(slash)
  const editorRef = React.useRef<HTMLTextAreaElement | null>(null)
  const previewRef = React.useRef<HTMLIFrameElement | null>(null)
  const importFilesRef = React.useRef<(filePaths?: string[]) => Promise<void>>(async () => {})
  const lineRef = React.useRef<HTMLPreElement | null>(null)
  const saveTimer = React.useRef<number | null>(null)
  const syncScrollRef = React.useRef(syncScroll)
  const scrollSyncSource = React.useRef<"editor" | "preview" | null>(null)
  const scrollSyncTimer = React.useRef<number | null>(null)
  const previewScrollCleanup = React.useRef<(() => void) | null>(null)
  const paletteItemRefs = React.useRef(new Map<string, HTMLButtonElement>())

  const activeFile = files.find(file => file.path === activePath)
  const activeTitle = activeFile?.title || (activeFile ? stripMarkdownExtension(activeFile.name) : "") || inferTitle(content) || "Untitled"
  const lineCount = Math.max(1, content.split("\n").length)
  const lineNumbers = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n")

  React.useEffect(() => {
    slashRef.current = slash
  }, [slash])

  React.useEffect(() => {
    if (!paletteOpen) return
    setPaletteQuery("")
    setPaletteIndex(0)
  }, [paletteOpen])

  React.useEffect(() => {
    syncScrollRef.current = syncScroll
  }, [syncScroll])

  const showToast = React.useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(""), 1800)
  }, [])

  const setTheme = React.useCallback((next: string) => {
    setThemeState(next)
    setPrefs({ theme: next })
  }, [])

  const refreshFiles = React.useCallback(async (dir = watchDir) => {
    if (!dir) return []
    const next = await api.listMarkdownFiles(dir)
    setFiles(next)
    return next
  }, [api, watchDir])

  const openFile = React.useCallback(async (filePath: string) => {
    const next = await api.readFile(filePath)
    if (next == null) return showToast("Could not open file")
    setActivePath(filePath)
    setContent(next)
    setDirty(false)
    setSaveLabel("Saved")
    setPrefs({ lastFilePath: filePath })
  }, [api, showToast])

  const saveNow = React.useCallback(async () => {
    if (!activePath) return false
    setSaveLabel("Saving...")
    const ok = await api.writeFile(activePath, content)
    if (!ok) {
      setSaveLabel("Save failed")
      return false
    }
    setDirty(false)
    setSaveLabel("Saved")
    await refreshFiles()
    return true
  }, [activePath, api, content, refreshFiles])

  React.useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  React.useEffect(() => {
    updatePreviewDocument()
  }, [content, theme])

  React.useEffect(() => {
    let live = true
    async function init() {
      const dir = await api.getWatchDir()
      if (!live) return
      setWatchDir(dir)
      const listed = dir ? await api.listMarkdownFiles(dir) : []
      if (!live) return
      setFiles(listed)
      const preferred = listed.find(file => file.path === activePath)?.path || listed[0]?.path
      if (preferred) await openFile(preferred)
      else setSaveLabel("Ready")
    }
    init()
    return () => { live = false }
  }, [])

  React.useEffect(() => {
    if (!dirty || !autosave) return
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => { void saveNow() }, autosaveDelay)
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [autosave, autosaveDelay, dirty, saveNow])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const currentSlash = slashRef.current
      if (currentSlash.open && ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(event.key)) {
        event.preventDefault()
        if (event.key === "ArrowDown") {
          const next = { ...currentSlash, index: Math.min(currentSlash.index + 1, currentSlash.items.length - 1) }
          slashRef.current = next
          setSlash(next)
        } else if (event.key === "ArrowUp") {
          const next = { ...currentSlash, index: Math.max(currentSlash.index - 1, 0) }
          slashRef.current = next
          setSlash(next)
        } else if (event.key === "Enter" || event.key === "Tab") {
          applySlashCommand(currentSlash.index)
        } else {
          setSlash({ open: false, start: -1, index: 0, items: [] })
        }
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setPaletteOpen(true)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        void saveNow().then(ok => ok && showToast("Saved"))
      }
      if (event.key === "Escape") {
        setPaletteOpen(false)
        setMenuOpen(false)
        setNewOpen(false)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previewScrollCleanup.current?.()
      if (scrollSyncTimer.current) window.clearTimeout(scrollSyncTimer.current)
    }
  }, [saveNow, showToast])

  function updateContent(next: string) {
    setContent(next)
    setDirty(true)
    setSaveLabel("Unsaved")
    window.setTimeout(updateSlashMenu, 0)
  }

  function markScrollSyncSource(source: "editor" | "preview") {
    scrollSyncSource.current = source
    if (scrollSyncTimer.current) window.clearTimeout(scrollSyncTimer.current)
    scrollSyncTimer.current = window.setTimeout(() => {
      scrollSyncSource.current = null
    }, 80)
  }

  function scrollRatio(element: { scrollTop: number; scrollHeight: number; clientHeight: number }) {
    const max = element.scrollHeight - element.clientHeight
    return max > 0 ? element.scrollTop / max : 0
  }

  function getPreviewScroller() {
    const doc = previewRef.current?.contentDocument
    return (doc?.scrollingElement || doc?.documentElement || doc?.body) as HTMLElement | null
  }

  function updatePreviewDocument() {
    const doc = previewRef.current?.contentDocument
    if (!doc?.head || !doc.body) return

    const currentRatio = scrollRatio(getPreviewScroller() || doc.documentElement)
    const parsed = new DOMParser().parseFromString(buildPreviewSrcdoc(content, theme), "text/html")
    doc.head.replaceChildren(...Array.from(parsed.head.childNodes, node => doc.importNode(node, true)))
    doc.body.replaceChildren(...Array.from(parsed.body.childNodes, node => doc.importNode(node, true)))

    window.requestAnimationFrame(() => {
      const scroller = getPreviewScroller()
      if (!scroller) return
      const max = scroller.scrollHeight - scroller.clientHeight
      scroller.scrollTop = max > 0 ? currentRatio * max : 0
    })
  }

  function syncPreviewFromEditor(editor: HTMLTextAreaElement) {
    if (!syncScrollRef.current) return
    const scroller = getPreviewScroller()
    if (!scroller) return
    markScrollSyncSource("editor")
    const max = scroller.scrollHeight - scroller.clientHeight
    scroller.scrollTop = max > 0 ? scrollRatio(editor) * max : 0
  }

  function syncEditorFromPreview() {
    if (!syncScrollRef.current) return
    const editor = editorRef.current
    const scroller = getPreviewScroller()
    if (!editor || !scroller) return
    markScrollSyncSource("preview")
    const max = editor.scrollHeight - editor.clientHeight
    editor.scrollTop = max > 0 ? scrollRatio(scroller) * max : 0
    if (lineRef.current) lineRef.current.scrollTop = editor.scrollTop
  }

  function handleEditorScroll(event: React.UIEvent<HTMLTextAreaElement>) {
    if (lineRef.current) lineRef.current.scrollTop = event.currentTarget.scrollTop
    if (!syncScrollRef.current || scrollSyncSource.current === "preview") return
    syncPreviewFromEditor(event.currentTarget)
  }

  function handlePreviewLoad() {
    previewScrollCleanup.current?.()
    updatePreviewDocument()
    if (editorRef.current) syncPreviewFromEditor(editorRef.current)
    const win = previewRef.current?.contentWindow
    if (!win) return
    const onPreviewScroll = () => {
      if (syncScrollRef.current && scrollSyncSource.current !== "editor") syncEditorFromPreview()
    }
    const onPreviewDragOver = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return
      event.preventDefault()
      event.dataTransfer.dropEffect = "copy"
    }
    const onPreviewDrop = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return
      event.preventDefault()
      const paths = Array.from(event.dataTransfer.files).map(file => api.getPathForFile(file)).filter(Boolean)
      if (paths.length) void importFilesRef.current(paths)
    }
    win.addEventListener("scroll", onPreviewScroll, { passive: true })
    win.addEventListener("dragover", onPreviewDragOver)
    win.addEventListener("drop", onPreviewDrop)
    previewScrollCleanup.current = () => {
      win.removeEventListener("scroll", onPreviewScroll)
      win.removeEventListener("dragover", onPreviewDragOver)
      win.removeEventListener("drop", onPreviewDrop)
    }
  }

  function commandMatches(command: SlashCommand, query: string) {
    if (!query) return true
    return [command.key, command.label, ...command.aliases].some(value => value.toLowerCase().includes(query))
  }

  function slashTriggerAtCaret() {
    const editor = editorRef.current
    if (!editor) return null
    const caret = editor.selectionStart
    const text = editor.value.slice(0, caret)
    const match = text.match(/(^|[\s>])\/([a-z0-9-]*)$/i)
    if (!match) return null
    return { start: caret - match[2].length - 1, query: match[2].toLowerCase() }
  }

  function updateSlashMenu() {
    const trigger = slashTriggerAtCaret()
    if (!trigger) {
      setSlash({ open: false, start: -1, index: 0, items: [] })
      return
    }
    const items = SLASH_COMMANDS.filter(command => commandMatches(command, trigger.query))
    setSlash({ open: items.length > 0, start: trigger.start, index: 0, items })
  }

  function replaceEditorRange(start: number, end: number, replacement: string, selectionStart?: number, selectionEnd?: number) {
    const editor = editorRef.current
    const next = `${content.slice(0, start)}${replacement}${content.slice(end)}`
    const caretStart = selectionStart ?? start + replacement.length
    const caretEnd = selectionEnd ?? caretStart
    if (editor) {
      // Apply the edit to the DOM immediately so fast typing after Enter or a
      // slash command lands at the new caret, not at the end of the document.
      editor.value = next
      editor.focus()
      editor.setSelectionRange(caretStart, caretEnd)
    }
    setContent(next)
    setDirty(true)
    setSaveLabel("Unsaved")
  }

  function applySlashCommand(index = slash.index) {
    const editor = editorRef.current
    const current = slashRef.current
    const command = current.items[index]
    if (!editor || !command || current.start < 0) return false
    replaceEditorRange(current.start, editor.selectionStart, command.snippet)
    setSlash({ open: false, start: -1, index: 0, items: [] })
    return true
  }

  function continueList() {
    const editor = editorRef.current
    if (!editor || editor.selectionStart !== editor.selectionEnd) return false
    const caret = editor.selectionStart
    const lineStart = content.lastIndexOf("\n", caret - 1) + 1
    const line = content.slice(lineStart, caret)
    const match = line.match(LIST_PREFIX)
    if (!match) return false
    if (line.trim() === match[0].trim()) {
      replaceEditorRange(lineStart, caret, "")
      return true
    }
    const [, indent, marker, gap, checkbox] = match
    const nextMarker = /^\d+/.test(marker) ? `${Number.parseInt(marker, 10) + 1}${marker.slice(-1)}` : marker
    const insert = `\n${indent}${nextMarker}${gap}${checkbox ? "[ ] " : ""}`
    replaceEditorRange(caret, caret, insert)
    return true
  }

  function insertTabSpaces() {
    const editor = editorRef.current
    if (!editor) return
    replaceEditorRange(editor.selectionStart, editor.selectionEnd, "  ")
  }

  function handleEditorKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const currentSlash = slashRef.current
    if (currentSlash.open && ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(event.key)) {
      event.preventDefault()
      event.stopPropagation()
      if (event.key === "ArrowDown") {
        const next = { ...currentSlash, index: Math.min(currentSlash.index + 1, currentSlash.items.length - 1) }
        slashRef.current = next
        setSlash(next)
      } else if (event.key === "ArrowUp") {
        const next = { ...currentSlash, index: Math.max(currentSlash.index - 1, 0) }
        slashRef.current = next
        setSlash(next)
      } else if (event.key === "Enter" || event.key === "Tab") applySlashCommand(currentSlash.index)
      else setSlash({ open: false, start: -1, index: 0, items: [] })
      return
    }
    if (event.key === "Enter" && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (continueList()) event.preventDefault()
      return
    }
    if (event.key === "Tab") {
      event.preventDefault()
      insertTabSpaces()
    }
  }

  async function createFile(event: React.FormEvent) {
    event.preventDefault()
    const title = newTitle.trim() || "Untitled"
    const result = await api.createMarkdownFile(watchDir, title)
    if (!result) return showToast("Could not create file")
    setNewOpen(false)
    setNewTitle("")
    const listed = await refreshFiles()
    setFiles(listed)
    await openFile(result.path)
    showToast(`Created ${result.name}`)
  }

  async function importFiles(filePaths?: string[]) {
    const imported = await api.importMarkdownFiles(filePaths)
    if (!imported.length) {
      if (filePaths?.length) showToast("No markdown files to import")
      return
    }
    await refreshFiles()
    await openFile(imported[imported.length - 1].path)
    showToast(imported.length === 1 ? `Imported ${imported[0].name}` : `Imported ${imported.length} files`)
  }

  importFilesRef.current = importFiles

  function hasDraggedFiles(event: React.DragEvent) {
    return Array.from(event.dataTransfer.types).includes("Files")
  }

  function onDragOver(event: React.DragEvent) {
    if (!hasDraggedFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
    setDropActive(true)
  }

  function onDragLeave(event: React.DragEvent) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setDropActive(false)
  }

  function onDrop(event: React.DragEvent) {
    if (!hasDraggedFiles(event)) return
    event.preventDefault()
    setDropActive(false)
    const paths = Array.from(event.dataTransfer.files).map(file => api.getPathForFile(file)).filter(Boolean)
    if (paths.length) void importFiles(paths)
  }

  async function renameFile(path = activePath) {
    if (!path) return
    const current = stripMarkdownExtension(files.find(file => file.path === path)?.name || "") || "Untitled"
    const next = window.prompt("Rename file", current)
    if (!next?.trim()) return
    const renamed = await api.renameMarkdownFile(path, next.trim())
    if (!renamed) return showToast("Could not rename file")
    await refreshFiles()
    if (path === activePath) setActivePath(renamed)
  }

  async function deleteFile() {
    if (!activePath) return
    if (!window.confirm("Delete this markdown file?")) return
    const ok = await api.deleteMarkdownFile(activePath)
    if (!ok) return showToast("Could not delete file")
    const listed = await refreshFiles()
    const next = listed[0]
    if (next) await openFile(next.path)
    else {
      setActivePath(null)
      setContent("")
    }
  }

  async function copyBrief() {
    const brief = `Use the markdown file at ${activePath || "an unsaved document"} as the source of truth.\n\n${content}`
    await navigator.clipboard.writeText(brief)
    showToast("Copied agent brief")
  }

  async function copyPath() {
    if (!activePath) return
    await navigator.clipboard.writeText(activePath)
    showToast("Copied path")
  }

  function cycleDelay() {
    const index = AUTOSAVE_DELAYS.indexOf(autosaveDelay)
    const next = AUTOSAVE_DELAYS[(index + 1) % AUTOSAVE_DELAYS.length]
    setAutosaveDelay(next)
    setPrefs({ autosaveDelayMs: next })
  }

  const paletteItems: PaletteItem[] = [
    ...files.map(file => {
      const title = file.title || stripMarkdownExtension(file.name)
      return {
        id: `file:${file.path}`,
        group: "Files" as const,
        label: title,
        detail: `${file.name} · ${relativeTime(file.mtime)}`,
        keywords: [file.name, file.path, title, "open document markdown md"],
        icon: <FileText size={15} />,
        run: () => openFile(file.path),
      }
    }),
    {
      id: "action:new",
      group: "Actions",
      label: "New markdown file",
      detail: "Create a document in the app library",
      keywords: ["create file document markdown md new plus"],
      shortcut: "⌘N",
      icon: <Plus size={15} />,
      run: () => setNewOpen(true),
    },
    {
      id: "action:import",
      group: "Actions",
      label: "Import markdown files",
      detail: "Copy .md files from anywhere into the app library",
      keywords: ["import open add upload existing file document markdown md"],
      icon: <FileUp size={15} />,
      run: () => importFiles(),
    },
    {
      id: "action:save",
      group: "Actions",
      label: "Save current file",
      detail: dirty ? "Write unsaved changes to disk" : "Current file is already saved",
      keywords: ["save write disk persist"],
      shortcut: "⌘S",
      icon: <Save size={15} />,
      run: () => saveNow().then(ok => ok && showToast("Saved")),
    },
    {
      id: "action:theme",
      group: "Actions",
      label: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
      detail: "Toggle the workbench color theme",
      keywords: ["theme appearance light dark"],
      icon: theme === "dark" ? <Sun size={15} /> : <Moon size={15} />,
      run: () => setTheme(theme === "dark" ? "light" : "dark"),
    },
    {
      id: "action:autosave",
      group: "Actions",
      label: autosave ? "Turn autosave off" : "Turn autosave on",
      detail: autosave ? "Manual saves only" : `Save after ${Math.round(autosaveDelay / 1000)} seconds`,
      keywords: ["autosave automatic save preference"],
      icon: <Save size={15} />,
      run: () => {
        setAutosave(!autosave)
        setPrefs({ autosaveEnabled: !autosave })
      },
    },
    {
      id: "action:autosave-delay",
      group: "Actions",
      label: "Cycle autosave delay",
      detail: `Currently ${Math.round(autosaveDelay / 1000)} seconds`,
      keywords: ["autosave delay interval seconds timing"],
      icon: <Save size={15} />,
      run: cycleDelay,
    },
    ...(activePath ? [
      {
        id: "action:rename",
        group: "Actions" as const,
        label: "Rename current file",
        detail: activeFile?.name || "Current markdown file",
        keywords: ["rename title file document"],
        icon: <Pencil size={15} />,
        run: () => renameFile(),
      },
      {
        id: "action:copy-path",
        group: "Actions" as const,
        label: "Copy file path",
        detail: activePath,
        keywords: ["copy path location clipboard"],
        icon: <Copy size={15} />,
        run: copyPath,
      },
      {
        id: "action:copy-brief",
        group: "Actions" as const,
        label: "Copy agent brief",
        detail: "Copy path plus full markdown content",
        keywords: ["copy agent brief prompt clipboard source"],
        icon: <Copy size={15} />,
        run: copyBrief,
      },
      {
        id: "action:browser",
        group: "Actions" as const,
        label: "Open in default app",
        detail: "Open the markdown file in your default app",
        keywords: ["open external default app editor"],
        icon: <ExternalLink size={15} />,
        run: () => api.openExternally(activePath),
      },
      {
        id: "action:finder",
        group: "Actions" as const,
        label: "Reveal in Finder",
        detail: "Show the file in its folder",
        keywords: ["reveal finder folder show"],
        icon: <ExternalLink size={15} />,
        run: () => api.revealInFinder(activePath),
      },
      {
        id: "action:delete",
        group: "Actions" as const,
        label: "Delete current file",
        detail: activeFile?.name || "Current markdown file",
        keywords: ["delete remove trash file document"],
        icon: <Trash2 size={15} />,
        run: deleteFile,
      },
    ] : []),
    {
      id: "view:split",
      group: "View",
      label: "Show editor and preview",
      detail: "Use split pane mode",
      keywords: ["view split both editor preview panes"],
      icon: <LayoutPanelTop size={15} />,
      run: () => setPaneMode("split"),
    },
    {
      id: "view:editor",
      group: "View",
      label: "Focus editor",
      detail: "Hide the preview pane",
      keywords: ["view editor markdown md source"],
      icon: <Code2 size={15} />,
      run: () => setPaneMode("editor"),
    },
    {
      id: "view:preview",
      group: "View",
      label: "Focus preview",
      detail: "Hide the editor pane",
      keywords: ["view preview render rendered output"],
      icon: <LayoutPanelTop size={15} />,
      run: () => setPaneMode("preview"),
    },
    {
      id: "view:sidebar",
      group: "View",
      label: railHidden ? "Show sidebar" : "Hide sidebar",
      detail: "Toggle the file library rail",
      keywords: ["sidebar rail files navigation hide show"],
      icon: <Menu size={15} />,
      run: () => setRailHidden(value => !value),
    },
  ]
  const filteredPaletteItems = paletteItems.filter(item => paletteItemMatches(item, paletteQuery))
  const paletteGroups: PaletteGroup[] = ["Files", "Actions", "View"]
  const groupedPaletteItems = paletteGroups
    .map(group => ({ group, items: filteredPaletteItems.filter(item => item.group === group) }))
    .filter(group => group.items.length > 0)

  React.useEffect(() => {
    setPaletteIndex(0)
  }, [paletteQuery, paletteOpen])

  React.useEffect(() => {
    if (paletteIndex <= filteredPaletteItems.length - 1) return
    setPaletteIndex(Math.max(0, filteredPaletteItems.length - 1))
  }, [filteredPaletteItems.length, paletteIndex])

  React.useEffect(() => {
    if (!paletteOpen) return
    const activeItem = filteredPaletteItems[paletteIndex]
    if (!activeItem) return
    paletteItemRefs.current.get(activeItem.id)?.scrollIntoView({ block: "nearest" })
  }, [filteredPaletteItems, paletteIndex, paletteOpen])

  function runPaletteItem(item: PaletteItem) {
    setPaletteOpen(false)
    setPaletteQuery("")
    void item.run()
  }

  function handlePaletteKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      setPaletteOpen(false)
      return
    }
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setPaletteIndex(index => Math.min(index + 1, Math.max(0, filteredPaletteItems.length - 1)))
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      setPaletteIndex(index => Math.max(index - 1, 0))
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      const item = filteredPaletteItems[paletteIndex]
      if (item) runPaletteItem(item)
    }
  }

  return (
    <div className={cn("app-shell", railHidden && "rail-hidden", dropActive && "drop-active")} data-theme={theme} data-pane-mode={paneMode} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <Sidebar>
        <SidebarHeader>
          <div className="grid grid-cols-[minmax(0,1fr)_2.125rem] gap-2">
            <button className="flex h-9 w-full items-center gap-2 rounded-lg border border-sidebar-border px-3 text-left text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" type="button" onClick={() => setPaletteOpen(true)}>
              <Search size={15} />
              <span className="min-w-0 flex-1 truncate">Search files, actions...</span>
              <kbd className="rounded border border-sidebar-border bg-sidebar-accent px-1.5 py-0.5 text-[10px]">⌘K</kbd>
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-lg border border-sidebar-border text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>
              <span>Files</span>
              <span className="flex items-center gap-0.5">
                <button className="rounded-md p-1 hover:bg-sidebar-accent" type="button" onClick={() => importFiles()} aria-label="Import markdown files" title="Import markdown files">
                  <FileUp size={15} />
                </button>
                <button className="rounded-md p-1 hover:bg-sidebar-accent" type="button" onClick={() => setNewOpen(true)} aria-label="Create markdown file">
                  <Plus size={15} />
                </button>
              </span>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {files.length ? files.map(file => {
                  const active = file.path === activePath
                  return (
                    <SidebarMenuItem key={file.path} className="group/menu-item">
                      <SidebarMenuButton isActive={active} onClick={() => openFile(file.path)}>
                        <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                          <strong className="truncate text-sm">{file.title || stripMarkdownExtension(file.name)}</strong>
                          <em className="text-[11px] not-italic text-sidebar-foreground/45">{relativeTime(file.mtime)}</em>
                        </span>
                      </SidebarMenuButton>
                      <SidebarMenuAction onClick={() => renameFile(file.path)} aria-label={`Rename ${file.name}`}>
                        <Pencil size={13} />
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  )
                }) : <li className="px-2 py-1 text-sm text-sidebar-foreground/50">No markdown files here yet. Drop .md files here or use import.</li>}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>

      <main className="workspace">
        <header className="topbar">
          <div className="doc-title-wrap">
            <button className="icon-button" type="button" onClick={() => setRailHidden(value => !value)} aria-label="Toggle sidebar"><Menu size={16} /></button>
            <h2 className="active-title">{activeTitle}</h2>
            <button className="icon-button" type="button" onClick={() => renameFile()} aria-label="Rename file"><Pencil size={14} /></button>
          </div>
          <div className="topbar-actions">
            <button className="control-button" type="button" onClick={() => saveNow().then(ok => ok && showToast("Saved"))}>Save</button>
            <button className="icon-button" type="button" onClick={() => setMenuOpen(value => !value)} aria-label="More actions"><MoreHorizontal size={16} /></button>
            {menuOpen && (
              <div className="popover">
                <button type="button" onClick={() => { setMenuOpen(false); void copyPath() }}>Copy path</button>
                <button type="button" onClick={() => { setMenuOpen(false); void copyBrief() }}>Copy agent brief</button>
                <button type="button" onClick={() => { setMenuOpen(false); activePath && void api.openExternally(activePath) }}>Open in default app</button>
                <button type="button" onClick={() => { setMenuOpen(false); activePath && void api.revealInFinder(activePath) }}>Reveal in Finder</button>
                <hr />
                <button type="button" onClick={() => { setMenuOpen(false); void renameFile() }}>Rename file</button>
                <button type="button" onClick={() => { setMenuOpen(false); void deleteFile() }}>Delete file</button>
              </div>
            )}
          </div>
        </header>

        <div className="pane-toolbar">
          <div className="pane-title editor-title"><span>Markdown</span><button className="icon-button" type="button" onClick={() => setPaneMode(paneMode === "editor" ? "split" : "editor")}>↗</button></div>
          <div className="pane-title preview-title"><span>Preview</span><button className="icon-button" type="button" onClick={() => setPaneMode(paneMode === "preview" ? "split" : "preview")}>↗</button></div>
        </div>

        <div className="splitter">
          <section className="editor-pane">
            <div className="editor-shell">
              <pre ref={lineRef} className="line-numbers" aria-hidden="true">{lineNumbers}</pre>
              <textarea
                ref={editorRef}
                className="markdown-editor"
                spellCheck={false}
                autoComplete="off"
                wrap="soft"
                value={content}
                onChange={event => updateContent(event.target.value)}
                onKeyDown={handleEditorKeyDown}
                onClick={() => window.setTimeout(updateSlashMenu, 0)}
                onKeyUp={() => window.setTimeout(updateSlashMenu, 0)}
                onScroll={handleEditorScroll}
                aria-label="Markdown editor"
                placeholder="Paste or write markdown here..."
              />
            </div>
            {slash.open && (
              <div className="slash-menu" role="listbox" aria-label="Slash commands">
                <ul>
                  {slash.items.map((item, index) => (
                    <li
                      key={item.key}
                      className={cn("slash-item", index === slash.index && "active")}
                      role="option"
                      aria-selected={index === slash.index}
                      onMouseEnter={() => setSlash(current => ({ ...current, index }))}
                      onMouseDown={event => {
                        event.preventDefault()
                        applySlashCommand(index)
                      }}
                    >
                      <strong>/{item.key}</strong>
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <section className="preview-pane">
            <iframe
              ref={previewRef}
              className="preview-frame"
              title="Markdown preview"
              onLoad={handlePreviewLoad}
            />
          </section>
        </div>

        <footer className="statusbar">
          <div className="status-left">
            <span>{dirty ? "Unsaved" : saveLabel}</span>
            <span>Lines: {lineCount}</span>
            <span>{watchDir ? "App Library" : "Library unavailable"}</span>
          </div>
          <div className="status-actions">
            <label className="autosave-toggle">
              <input type="checkbox" checked={autosave} onChange={event => { setAutosave(event.target.checked); setPrefs({ autosaveEnabled: event.target.checked }) }} />
              <span>Autosave</span>
            </label>
            <label className="autosave-toggle">
              <input type="checkbox" checked={syncScroll} onChange={event => { setSyncScroll(event.target.checked); setPrefs({ syncScrollEnabled: event.target.checked }) }} />
              <span>Sync scroll</span>
            </label>
            <button className="control-button" type="button" onClick={cycleDelay}>{Math.round(autosaveDelay / 1000)}s</button>
          </div>
        </footer>
      </main>

      {paletteOpen && (
        <div className="palette-layer">
          <div className="backdrop" onClick={() => setPaletteOpen(false)} />
          <div className="palette-card">
            <Command>
              <CommandInput
                autoFocus
                value={paletteQuery}
                onChange={event => setPaletteQuery(event.target.value)}
                onKeyDown={handlePaletteKeyDown}
                placeholder="Search files, actions, view modes..."
                aria-label="Command menu search"
              />
              <CommandList>
                {filteredPaletteItems.length ? groupedPaletteItems.map(group => (
                  <CommandGroup key={group.group}>
                    <CommandGroupHeading>{group.group}</CommandGroupHeading>
                    {group.items.map(item => {
                      const active = filteredPaletteItems[paletteIndex]?.id === item.id
                      return (
                        <CommandItem
                          key={item.id}
                          ref={node => {
                            if (node) paletteItemRefs.current.set(item.id, node)
                            else paletteItemRefs.current.delete(item.id)
                          }}
                          active={active}
                          onMouseEnter={() => setPaletteIndex(filteredPaletteItems.findIndex(match => match.id === item.id))}
                          onClick={() => runPaletteItem(item)}
                        >
                          <span className="command-icon">{item.icon}</span>
                          <span className="command-copy">
                            <strong>{item.label}</strong>
                            <em>{item.detail}</em>
                          </span>
                          {item.shortcut ? <CommandShortcut>{item.shortcut}</CommandShortcut> : null}
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                )) : (
                  <CommandEmpty>No files or commands match "{paletteQuery}".</CommandEmpty>
                )}
              </CommandList>
            </Command>
          </div>
        </div>
      )}

      {newOpen && (
        <div className="modal-layer">
          <div className="backdrop" onClick={() => setNewOpen(false)} />
          <form className="modal-card" onSubmit={createFile}>
            <div>
              <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">New file</p>
              <h2 className="m-0 mt-1 text-xl font-bold">Create markdown file</h2>
            </div>
            <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
              <span>Title</span>
              <input value={newTitle} onChange={event => setNewTitle(event.target.value)} placeholder="My Report" required />
            </label>
            <div className="flex justify-end gap-2">
              <button className="control-button" type="button" onClick={() => setNewOpen(false)}>Cancel</button>
              <button className="control-button" type="submit">Create file</button>
            </div>
          </form>
        </div>
      )}

      <div className={cn("toast", toast && "visible")}>{toast}</div>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
