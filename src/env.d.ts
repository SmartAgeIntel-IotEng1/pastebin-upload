/// <reference types="vite/client" />
/// <reference types="@ztools-center/ztools-api-types" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}

interface FileInfo {
  name: string
  size: number
  mtimeMs: number
  ext: string
}

interface Services {
  readFile: (file: string) => string
  readFileAsBase64: (filePath: string) => string
  getFileInfo: (filePath: string) => FileInfo
}

declare global {
  interface Window {
    services: Services
  }
}

export {}
