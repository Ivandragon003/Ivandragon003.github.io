import { useEffect } from 'react'
import { chapters } from '../story/chapters'
import { useStory } from '../story/storyStore'
import { apps, internship, personal, university, type AppId, type Item } from '../data/projects'
export function Overlay() {
  const s = useStory(), i = chapters.findIndex((c) => c.id === s.chapter), c = chapters[i], list = s.open === 'laurea' ? university : s.open === 'ai' ? personal : null, app = s.open && !list ? apps[s.open as AppId] : null
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const t = useStory.getState(); if (e.key === 'Escape') t.close(); else if (e.key === 'ArrowRight' && !t.open) t.go(1); else if (e.key === 'ArrowLeft' && !t.open) t.go(-1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  if (!s.started) return null
  return (
    <>
      <div className={'ui' + (s.open ? ' off' : '') + (s.chapter === 'finale' ? ' end' : '')} inert={!!s.open}>
        <div className={'cap' + (s.moving ? ' wait' : '')} aria-live="polite">{c.years && <p className="anni">{c.years}</p>}<h2>{c.title}</h2><p>{c.line}</p>{c.action && <button className="main" onClick={() => s.show(c.id as 'laurea' | 'ai')}>{c.action}</button>}{c.id === 'finale' && <div className="azioni"><a className="main" href="#progetti">Tutti i progetti</a><button className="main vuoto" onClick={() => s.goTo('stanza')}>Rivivi il percorso</button></div>}</div>
        <div className="alto" role="navigation" aria-label="Principale"><a href="#chi-sono">Chi sono</a><a href="#progetti">Progetti</a><a href="#competenze">Competenze</a><a href="#contatti">Contatti</a></div>
        <nav aria-label="Percorso">
          {s.moving && <button className="skip" onClick={s.skipMove}>Salta animazione</button>}
          <ol>{chapters.map((x, n) => <li key={x.id}><button aria-current={n === i ? 'step' : undefined} onClick={() => s.goTo(x.id)}>{x.tab}</button></li>)}</ol>
          <button className="arrow" onClick={() => s.go(-1)} disabled={i === 0} aria-label="Indietro">←</button>
          <button className="arrow" onClick={() => s.go(1)} disabled={i === chapters.length - 1} aria-label="Avanti">→</button>
        </nav>
      </div>
      {list && <Panel title={s.open === 'ai' ? 'Progetti personali' : 'Tirocinio e progetti'} close={s.close}>{s.open === 'laurea' && <Row p={internship} />}{list.map((p) => <Row key={p.name} p={p} />)}</Panel>}
      {app && <Panel title={app.name} close={s.close}><p>{app.text}</p><p className="by">{app.tech}</p><a className="main" href={app.url} target="_blank" rel="noreferrer">Apri su Google Play</a></Panel>}
      <div className={'veil' + (s.veil ? ' on' : '')} aria-hidden="true" />
    </>
  )
}
const Row = ({ p }: { p: Item }) => <section><h3>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name}</h3><p>{p.text}</p><p className="by">{p.tech}</p></section>
const Panel = ({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) => <aside className="panel" role="dialog" aria-label={title}><h2>{title}</h2>{children}<button className="x" autoFocus onClick={close}>Chiudi</button></aside>
