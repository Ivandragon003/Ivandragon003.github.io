export interface Item { name: string; text: string; tech: string; url?: string }
export type AppId = 'mivumi' | 'intempo' | 'chain'
const G = 'https://github.com/Ivandragon003/', P = 'https://play.google.com/store/apps/details?id='
export const internship: Item = { name: 'Infocube, full stack developer', text: 'Tirocinio da aprile a luglio 2026: un sistema che genera documenti partendo da template, con supporto AI per crearli ed estrarli.', tech: 'React, NestJS, TypeScript' }
export const university: Item[] = [
  { name: 'AriaOra Napoli', text: 'Confronta le previsioni sulla qualità dell’aria con le misure delle centraline di Napoli e provincia. Progetto di gruppo.', tech: 'React, FastAPI, PostgreSQL, MQTT, Docker' },
  { name: 'Neural', text: 'Una rete neurale scritta da zero che riconosce cifre scritte a mano. Progetto di gruppo.', tech: 'Python, NumPy' },
  { name: 'BugBoard26', text: 'Piattaforma per segnalare e seguire i bug di un progetto, con accesso tramite JWT.', tech: 'Spring Boot, React, JUnit 5', url: G + 'BugBoard26' },
  { name: 'RegexRiddle', text: 'Sfide da creare e risolvere con le espressioni regolari.', tech: 'Angular, NestJS, PostgreSQL, Docker', url: G + 'REGEXRIDDLE' },
  { name: 'UninaFoodLab', text: 'Gestione di corsi di cucina e chef.', tech: 'Java, JavaFX, PostgreSQL, Docker', url: G + 'UninaFoodLab' },
  { name: 'Forza 4', text: 'Gioco client-server da terminale, con socket e thread.', tech: 'C', url: G + 'forza4' },
  { name: 'Progetto SQL', text: 'Database con query complesse e controlli sull’integrità dei dati.', tech: 'PostgreSQL', url: G + 'progetto-sql' },
]
export const personal: Item[] = [
  { name: 'VideoQuiz Studio', text: 'Genera video quiz: propone le domande, le fa rivedere, registra la voce in locale ed esporta il video.', tech: 'React, Spring Boot, Remotion, Docker' },
  { name: 'FootPredictor', text: 'Analizza le partite di calcio, confronta probabilità e quote e simula puntate virtuali. Non usa denaro reale.', tech: 'React, Node.js, TypeScript, libSQL' },
  { name: 'ITalWeb OS', text: 'Gestionale per web agency, sviluppato in team: clienti, preventivi, creazione e manutenzione di siti.', tech: 'Node.js' },
]
export const apps: Record<AppId, Item & { shot: string; ratio: number }> = {
  mivumi: { name: 'Mivumi', text: 'Tiene traccia di film e serie: cosa guardare, quando esce il prossimo episodio, a che punto sei arrivato.', tech: 'Flutter, API di Trakt, Cloudflare Workers', url: P + 'app.mivumi', shot: 'assets/mivumi-1.webp?v=3', ratio: 1081 / 520 },
  intempo: { name: 'InTempo', text: 'Ricorda scadenze e rinnovi e tiene il conto di quanto paghi. Non serve un account: i dati restano sul telefono.', tech: 'Flutter, SQLite', url: P + 'com.scadenze.scadenze', shot: 'assets/intempo-1.webp?v=3', ratio: 1127 / 520 },
  chain: { name: 'Chain Reaction: Infinity', text: 'Un puzzle che si gioca offline. Tocchi un gruppo di blocchi, il resto cade e parte la reazione.', tech: 'Godot, GDScript', url: P + 'com.ivan.chainreaction', shot: 'assets/chain-1.webp?v=2', ratio: 1068 / 600 },
}
