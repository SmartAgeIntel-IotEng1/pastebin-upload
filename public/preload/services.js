const fs = require('node:fs')
const path = require('node:path')

window.services = {
  readFile(file) {
    return fs.readFileSync(file, { encoding: 'utf-8' })
  },

  readFileAsBase64(filePath) {
    const buffer = fs.readFileSync(filePath)
    return buffer.toString('base64')
  },

  getFileInfo(filePath) {
    const stats = fs.statSync(filePath)
    return {
      name: path.basename(filePath),
      size: stats.size,
      mtimeMs: stats.mtimeMs,
      ext: path.extname(filePath).toLowerCase(),
    }
  },
}
