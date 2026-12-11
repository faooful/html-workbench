const { contextBridge, ipcRenderer, webUtils } = require('electron')

contextBridge.exposeInMainWorld('markdownAPI', {
  listMarkdownFiles:  (dirPath)           => ipcRenderer.invoke('list-markdown-files', dirPath),
  readFile:           (filePath)          => ipcRenderer.invoke('read-file', filePath),
  writeFile:          (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
  openExternally:     (filePath)          => ipcRenderer.invoke('open-externally', filePath),
  revealInFinder:     (filePath)          => ipcRenderer.invoke('reveal-in-finder', filePath),
  getWatchDir:        ()                  => ipcRenderer.invoke('get-watch-dir'),
  setWatchDir:        (dirPath)           => ipcRenderer.invoke('set-watch-dir', dirPath),
  chooseDirectory:    ()                  => ipcRenderer.invoke('choose-directory'),
  createMarkdownFile: (dirPath, title)    => ipcRenderer.invoke('create-markdown-file', dirPath, title),
  deleteMarkdownFile: (filePath)          => ipcRenderer.invoke('delete-markdown-file', filePath),
  renameMarkdownFile: (oldPath, newName)  => ipcRenderer.invoke('rename-markdown-file', oldPath, newName),
  importMarkdownFiles: (filePaths)        => ipcRenderer.invoke('import-markdown-files', filePaths),
  getPathForFile:     (file)              => webUtils.getPathForFile(file),
})
