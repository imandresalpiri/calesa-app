import { leerAjustesDeLeads, leerContextoDeAlta, leerLayoutDeLeads } from '@/modules/leads'
import { AcomodoDelAltaDiferido } from '@/modules/leads/pantallas/acomodo-del-alta'
import { datosO } from '@/shared/lib/errores'

// El editor del acomodo con lo que dibuja: el acomodo guardado y su versión, el layout de los leads y, para la muestra, los tipos, los orígenes y cuántos
// teléfonos extra admite el alta. Un error de lectura sube al `error.tsx` («Reintentar»).
export async function SeccionAcomodo() {
  const [ajustes, layout, contexto] = await Promise.all([
    leerAjustesDeLeads(),
    leerLayoutDeLeads(),
    leerContextoDeAlta(),
  ])
  const { acomodo } = datosO(ajustes)
  const { tipos, origenes, telefonosExtra } = datosO(contexto)
  return (
    <AcomodoDelAltaDiferido
      lectura={acomodo.lectura}
      actualizadoEn={acomodo.actualizadoEn}
      layout={datosO(layout)}
      muestra={{ tipos, origenes, maximoDeExtras: telefonosExtra.maximo }}
    />
  )
}
