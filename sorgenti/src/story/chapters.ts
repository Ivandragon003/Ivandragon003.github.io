/** Ogni capitolo: dove si ferma la telecamera, quanto dura l'arrivo, che luce c'e'. Coordinate in metri. */
export type ChapterId = 'stanza' | 'liceo' | 'laurea' | 'ai' | 'finale'
export type Mood = 'giorno' | 'notte' | 'lava'
export interface Shot { pos: [number, number, number]; look: [number, number, number]; fov: number; /** quota della larghezza da tenere in verticale */ tall?: number }
export interface Chapter { id: ChapterId; tab: string; title: string; years?: string; line: string; shot: Shot; via?: [number, number, number][]; duration: number; mood: Mood; action?: string }
export const OPENING: Shot = { pos: [1.95, 1.6, 5.85], look: [-0.1, 1.3, 0], fov: 50 }
/** punto da cui il quadro e il mondo dietro la tela coincidono esattamente */
export const PORTAL: Shot = { pos: [-0.62, 1.55, 3.2], look: [-0.62, 1.72, 0], fov: 42 }
export const chapters: Chapter[] = [
  { id: 'stanza', tab: 'Inizio', title: 'Ivan De Felice', line: 'Sviluppatore full-stack. Questo è il mio percorso.', shot: { pos: [1.55, 1.42, 5.7], look: [-0.62, 1.34, 0], fov: 45.7 }, duration: 2.6, mood: 'giorno' },
  { id: 'liceo', tab: 'Liceo', title: 'Liceo scientifico', years: '2018 – 2023', line: 'Elio Vittorini, Napoli.', shot: { pos: [-0.7, 1.55, 3.2], look: [-1.93, 1.3, 6], fov: 44 }, via: [[0.9, 1.5, 4.1]], duration: 2.8, mood: 'giorno' },
  { id: 'laurea', tab: 'Laurea', title: 'Laurea in Informatica', years: '2023 – 2026', line: 'Università degli Studi di Napoli Federico II.', shot: { pos: [2.05, 1.36, 3.25], look: [3.42, 0.98, 2.22], fov: 33.2 }, via: [[0.8, 1.5, 3.9]], duration: 2.8, mood: 'giorno', action: 'Tirocinio e progetti' },
  { id: 'ai', tab: 'AI', title: 'Magistrale in Informatica (AI)', years: '2026 – in corso', line: 'Università degli Studi di Napoli Federico II.', shot: { pos: [2.3, 1.13, 2.5], look: [3.34, 0.985, 2.33], fov: 33, tall: 0.66 }, duration: 2, mood: 'notte', action: 'Progetti personali' },
  { id: 'finale', tab: 'App', title: 'Le mie app', line: 'Sono su Google Play: tocca un telefono.', shot: PORTAL, duration: 6.6, mood: 'lava' },
]
