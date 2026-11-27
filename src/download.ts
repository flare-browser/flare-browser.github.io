import { createContext, useContext } from 'react'
export const DownloadContext = createContext<() => void>(() => {})
export const useDownload = () => useContext(DownloadContext)
