// Lo que ocupa un aviso pegado bajo la barra superior («Ver como»): lo publica en `<html>` para que lo que se pega ahí debajo (la barra
// pegajosa de un listado y lo que cuelga de ella) no quede tapado. Sin aviso, la variable no está.
export const VARIABLE_ALTO_DEL_AVISO = '--alto-del-aviso'

// Para el `ref` del aviso: mide mientras está montado.
export function publicarElAltoDelAviso(aviso: HTMLElement | null) {
  if (!aviso) {
    return
  }
  const pagina = document.documentElement
  const observador = new ResizeObserver(() => {
    pagina.style.setProperty(VARIABLE_ALTO_DEL_AVISO, `${String(aviso.offsetHeight)}px`)
  })
  observador.observe(aviso)
  return () => {
    observador.disconnect()
    pagina.style.removeProperty(VARIABLE_ALTO_DEL_AVISO)
  }
}
