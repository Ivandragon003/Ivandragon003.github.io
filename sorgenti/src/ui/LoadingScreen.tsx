import { useStory } from '../story/storyStore'
export function LoadingScreen() {
  const { progress, ready, error, started, start } = useStory(), p = Math.round(progress * 100)
  return (
    <section className={'load' + (started ? ' gone' : '') + (ready ? ' ready' : '')} aria-hidden={started}>
      <h1>The Eruption</h1><p>Ivan De Felice, sviluppatore.<br />Il mio percorso, dentro una stanza.</p>
      {!started && <a className="salta" href="#lavori">Vai subito alle app</a>}
      {error ? <p role="alert">La stanza non si è caricata. Ricarica la pagina, oppure prova con un browser aggiornato.</p>
        : ready ? <button ref={(b) => { if (b && scrollY < 40) b.focus({ preventScroll: true }) }} className="main" onClick={start} tabIndex={started ? -1 : 0}>Entra nella stanza</button>
        : <div className="bar" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Caricamento"><i style={{ transform: `scaleX(${progress})` }} /><span>{p}%</span></div>}
    </section>
  )
}
