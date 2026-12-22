import { create } from 'zustand'
import { chapters, type ChapterId } from './chapters'
import type { AppId } from '../data/projects'
export type Panel = 'laurea' | 'ai' | AppId
interface Story {
  progress: number; ready: boolean; error: boolean; started: boolean; chapter: ChapterId; from: ChapterId | null; moving: boolean; skip: number; open: Panel | null; veil: boolean
  setProgress: (p: number) => void; setReady: () => void; setError: () => void; start: () => void; go: (d: 1 | -1) => void; goTo: (c: ChapterId) => void; arrived: () => void; skipMove: () => void; show: (p: Panel) => void; close: () => void
}
const idx = (c: ChapterId) => chapters.findIndex((x) => x.id === c)
export const useStory = create<Story>((set, get) => ({
  progress: 0, ready: false, error: false, started: false, chapter: 'stanza', from: null, moving: false, skip: 0, open: null, veil: false,
  setProgress: (progress) => set({ progress }), setReady: () => set({ ready: true }), setError: () => set({ error: true }),
  start: () => set({ started: true, moving: true }),
  go: (d) => { const n = chapters[idx(get().chapter) + d]; if (n) get().goTo(n.id) },
  goTo: (c) => {
    const s = get(); if (!s.started || s.veil || c === s.chapter) return
    // dal quadro si esce con una dissolvenza: niente volo all'indietro attraverso la tela
    if (s.chapter === 'finale') { set({ veil: true, open: null }); setTimeout(() => { set({ chapter: c, from: 'finale', moving: true }); setTimeout(() => set({ veil: false }), 120) }, 420) } else set({ chapter: c, from: s.chapter, moving: true, open: null })
  },
  arrived: () => set({ moving: false }), skipMove: () => set((s) => ({ skip: s.skip + 1 })),
  show: (open) => { if (!get().moving) set({ open }) }, close: () => set({ open: null }),
}))
