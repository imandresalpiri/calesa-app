'use client'

import { useEffect, useRef, useState } from 'react'
import { leerMasSeguimientos, leerTiposDeSeguimiento } from '../../../composicion.client'
import type { TipoDeSeguimiento } from '../../../entities/alta'
import type { PaginaDeSeguimientos } from '../../../entities/seguimiento'

export type DatosDeTodos = {
  pagina: PaginaDeSeguimientos
  tipos: TipoDeSeguimiento[]
}

// Cada lectura dice de qué lead y con qué término se hizo: lo dibujado y lo que pide «Ver más» van con el mismo.
type Lectura = { leadId: string; texto: string | null } & (
  { estado: 'listo'; datos: DatosDeTodos } | { estado: 'error' }
)

// Lo que lee «Ver todos los seguimientos» al abrirse, desde el navegador: la primera página (que dice si se puede anotar), con el término
// si se busca, y los tipos activos (una lista fija de configuración, que no crece con el lead: se leen una vez, no por cada término). La
// ficha no lo paga hasta entonces.
async function leer(
  leadId: string,
  texto: string | null,
  conocidos: TipoDeSeguimiento[] | null,
): Promise<Lectura> {
  try {
    const [pagina, tipos] = await Promise.all([
      leerMasSeguimientos({ leadId, antes: null, texto }),
      conocidos
        ? Promise.resolve({ ok: true as const, data: conocidos })
        : leerTiposDeSeguimiento(),
    ])
    if (!pagina.ok || !tipos.ok) {
      return { leadId, texto, estado: 'error' }
    }
    return { leadId, texto, estado: 'listo', datos: { pagina: pagina.data, tipos: tipos.data } }
  } catch {
    return { leadId, texto, estado: 'error' }
  }
}

// La lectura de «Ver todos» con el término del campo (`?q=`). Sólo cuenta la última: una respuesta de un término viejo se descarta. Mientras
// llega la de otro término, lo anterior queda (`leyendo`: se dibuja atenuado); la primera vez, nada (el esqueleto).
export function useLecturaDeTodos(leadId: string, texto: string | null) {
  const [lectura, setLectura] = useState<Lectura | null>(null)
  const [intento, setIntento] = useState(0)
  const tipos = useRef<TipoDeSeguimiento[] | null>(null)
  useEffect(() => {
    let vigente = true
    void leer(leadId, texto, tipos.current).then((nueva) => {
      if (!vigente) {
        return
      }
      if (nueva.estado === 'listo') {
        tipos.current = nueva.datos.tipos
      }
      setLectura(nueva)
    })
    return () => {
      vigente = false
    }
  }, [leadId, texto, intento])

  // Una lectura de otro lead no vale: se espera la nueva.
  const delLead = lectura?.leadId === leadId ? lectura : null
  return {
    lectura: delLead,
    leyendo: delLead !== null && delLead.texto !== texto,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
