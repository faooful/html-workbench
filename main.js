const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron')
const path = require('path')
const fs = require('fs')

let mainWindow

function extractMarkdownTitle(content) {
  const text = String(content || '')
  const frontmatter = text.match(/^---\s*\n([\s\S]*?)\n---/)
  const fmTitle = frontmatter && frontmatter[1].match(/^title:\s*["']?(.+?)["']?\s*$/m)
  if (fmTitle) return fmTitle[1].trim()
  const heading = text.match(/^#\s+(.+?)\s*#*\s*$/m)
  return heading ? heading[1].trim() : null
}

function getLibraryDir() {
  const dir = path.join(__dirname, 'markdown-files')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

const isMarkdownName = name => /\.(md|markdown)$/i.test(name) && !name.startsWith('.')

function uniqueLibraryPath(dirPath, filename) {
  const ext = path.extname(filename)
  const base = path.basename(filename, ext)
  let filePath = path.join(dirPath, filename)
  let counter = 1
  while (fs.existsSync(filePath)) {
    filePath = path.join(dirPath, `${base}-${counter++}${ext}`)
  }
  return filePath
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#151515',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false,
    },
  })
  mainWindow.loadFile(path.join(__dirname, 'dist', 'renderer', 'app.html'))
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('get-watch-dir', () => {
  try { return getLibraryDir() } catch (_) { return null }
})

ipcMain.handle('set-watch-dir', () => {
  return true
})

ipcMain.handle('choose-directory', async () => {
  try { return getLibraryDir() } catch (_) { return null }
})

ipcMain.handle('list-markdown-files', () => {
  try {
    const dirPath = getLibraryDir()
    if (!dirPath || !fs.existsSync(dirPath)) return []
    return fs.readdirSync(dirPath)
      .filter(isMarkdownName)
      .map(name => {
        const filePath = path.join(dirPath, name)
        const stat = fs.statSync(filePath)
        let title = null
        try { title = extractMarkdownTitle(fs.readFileSync(filePath, 'utf8')) } catch (_) {}
        return { name, path: filePath, mtime: stat.mtimeMs, size: stat.size, title }
      })
      .sort((a, b) => b.mtime - a.mtime)
  } catch (_) {
    return []
  }
})

ipcMain.handle('read-file', (_, filePath) => {
  try { return fs.readFileSync(filePath, 'utf8') } catch (_) { return null }
})

ipcMain.handle('write-file', (_, filePath, content) => {
  try { fs.writeFileSync(filePath, content, 'utf8'); return true } catch (_) { return false }
})

ipcMain.handle('open-externally', (_, filePath) => {
  return shell.openPath(filePath)
})

ipcMain.handle('reveal-in-finder', (_, filePath) => {
  shell.showItemInFolder(filePath)
  return true
})

ipcMain.handle('create-markdown-file', (_, _dirPath, title) => {
  try {
    const dirPath = getLibraryDir()
    const slug = String(title || 'untitled')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'untitled'
    let filename = `${slug}.md`
    let filePath = path.join(dirPath, filename)
    let counter = 1
    while (fs.existsSync(filePath)) {
      filename = `${slug}-${counter++}.md`
      filePath = path.join(dirPath, filename)
    }
    const heading = String(title || 'Untitled').replace(/\s+/g, ' ').trim() || 'Untitled'
    fs.writeFileSync(filePath, `# ${heading}\n\nStart writing here.\n`, 'utf8')
    return { name: filename, path: filePath }
  } catch (_) {
    return null
  }
})

ipcMain.handle('import-markdown-files', async (_, filePaths) => {
  let sources = Array.isArray(filePaths) ? filePaths : []
  if (!sources.length) {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Import markdown files',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
    })
    if (result.canceled) return []
    sources = result.filePaths
  }
  const dirPath = getLibraryDir()
  const imported = []
  for (const source of sources) {
    try {
      const name = path.basename(String(source))
      if (!isMarkdownName(name) || !fs.statSync(source).isFile()) continue
      if (path.dirname(path.resolve(source)) === dirPath) continue
      const filePath = uniqueLibraryPath(dirPath, name)
      fs.copyFileSync(source, filePath, fs.constants.COPYFILE_EXCL)
      imported.push({ name: path.basename(filePath), path: filePath })
    } catch (_) {}
  }
  return imported
})

ipcMain.handle('delete-markdown-file', (_, filePath) => {
  try { fs.unlinkSync(filePath); return true } catch (_) { return false }
})

ipcMain.handle('rename-markdown-file', (_, oldPath, newName) => {
  try {
    const dir = path.dirname(oldPath)
    const base = /\.(md|markdown)$/i.test(newName) ? newName : `${newName}.md`
    const newPath = path.join(dir, base)
    fs.renameSync(oldPath, newPath)
    return newPath
  } catch (_) {
    return null
  }
})
