import { leerResumenDeLaCadena, type OrigenDeLaCadena } from '@/modules/logistica'
import { EstadoDeLaGrafica, FilaDeLaCadena } from '@/modules/logistica/pantallas/cadena'
import { rutaDeParteDelOrigen } from '@/shared/lib/rutas'

// La fila de la cadena de un origen. Si falla la lectura, el error con «Reintentar»; un origen sin fases dice dónde configurarlas. Los dos, con el alto de la fila.
// `sinEnlaces`: la del Modo Live. La llama la página tras `abrirLaPestana` (ya pasó `await connection()`).
export async function CadenaDelOrigen({
  origen,
  enlaceAFlujos,
  sinEnlaces = false,
}: {
  origen: OrigenDeLaCadena
  enlaceAFlujos: boolean
  sinEnlaces?: boolean
}) {
  const resumen = await leerResumenDeLaCadena(origen.id)
  if (!resumen.ok) {
    return <EstadoDeLaGrafica tipo="error" enLaFila />
  }
  if (resumen.data.fases.length === 0) {
    return (
      <EstadoDeLaGrafica
        tipo="sin_fases"
        enlaceAlFlujo={enlaceAFlujos ? rutaDeParteDelOrigen(origen.id, 'fases') : undefined}
        enLaFila
      />
    )
  }
  return (
    <FilaDeLaCadena
      resumen={resumen.data}
      origenId={origen.id}
      etiqueta={`Fases de la cadena de ${origen.nombre}`}
      sinEnlaces={sinEnlaces}
    />
  )
}
