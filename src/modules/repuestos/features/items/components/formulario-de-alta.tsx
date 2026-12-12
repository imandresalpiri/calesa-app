'use client'

import type { KeyboardEvent } from 'react'
import type { EntradaDelAlta } from '../../../entities/items/alta'
import type { CatalogosDeLaHoja } from '../../../entities/items/hoja'
import { useAltaDeItem } from '../hooks/use-alta-de-item'
import type { ResultadoDelAlta } from '../hooks/use-altas-y-bajas-de-items'
import { AvisoDeTopeDeLaHoja } from './avisos-de-la-hoja'
import { CamposDelAlta } from './campos-del-alta'
import { PieDelAlta } from './pie-del-alta'
import { TandaDelAlta } from './tanda-del-alta'

type Props = {
  catalogos: CatalogosDeLaHoja
  // Las descripciones de lo agregado en esta apertura, en el orden en que se agregó.
  agregados: readonly string[]
  // La hoja llegó a su tope: ya no cabe otro ítem.
  llena: boolean
  alAgregar: (id: string, entrada: EntradaDelAlta) => Promise<ResultadoDelAlta>
  alCerrar: () => void
}

// «Agregar ítem» (`?panel=nuevo-item`): una sola sección, lo básico a la vista. «Agregar ítem» agrega y cierra; «Agregar y seguir» (Ctrl/Cmd+Enter) deja el formulario vacío con el foco en la descripción y
// conserva tipo, condición, vía, taller, bodega, fecha de pedido y N.º de orden (lo que suele repetirse en un pedido) y vacía descripción y tracking. Lo demás del ítem se completa en su panel.
export function FormularioDeAlta({ catalogos, agregados, llena, alAgregar, alCerrar }: Props) {
  const alta = useAltaDeItem({ llena, alAgregar, alCerrar })
  const { rechazo } = alta
  const alTeclear = (evento: KeyboardEvent<HTMLFormElement>) => {
    if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
      evento.preventDefault()
      void alta.agregar(true)
    }
  }
  return (
    <form
      aria-label="Agregar ítem"
      noValidate
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4"
      onSubmit={(evento) => {
        evento.preventDefault()
        void alta.agregar(false)
      }}
      onKeyDown={alTeclear}
    >
      <TandaDelAlta agregados={agregados} />
      <CamposDelAlta
        catalogos={catalogos}
        entrada={alta.entrada}
        enCurso={alta.enCurso}
        errorDe={alta.errorDe}
        alCambiar={alta.cambiar}
      />
      <p className="text-(length:--text-sm) text-(--color-ink-faint)">
        Lo demás se completa en el ítem.
      </p>
      {llena ? <AvisoDeTopeDeLaHoja /> : null}
      {rechazo !== null && rechazo.campo === null ? (
        <p role="alert" className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {rechazo.motivo}
        </p>
      ) : null}
      <PieDelAlta
        enCurso={alta.enCurso}
        llena={llena}
        escrito={alta.escrito}
        alAgregarYSeguir={() => {
          void alta.agregar(true)
        }}
        alDescartar={() => {
          alta.vaciar()
          alCerrar()
        }}
        alCerrar={alCerrar}
      />
    </form>
  )
}
