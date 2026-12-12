'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { cn } from 'cn'
import { Drawer } from '@/shared/ui/drawer'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useConsultaDeMedios } from '@/shared/ui/use-consulta-de-medios'
import { PanelDeAyudaDiferido } from '../diferidos'
import { ID_DE_LA_AYUDA } from './boton-de-ayuda'
import type { PropsDelPanelDeAyuda, UsoDelPanel } from './panel-de-ayuda'

const ANCHA = '(min-width: 1280px)'
const TITULO = 'Ayuda al cotizar'

const SIN_SUSCRIPCION = () => () => undefined

type Props = {
  abierta: boolean
  // La ✕ o Esc del `Drawer`: la persona eligió cerrarla (se recuerda).
  alCerrar: () => void
  // Tras poner una cifra desde el `Drawer`: se cierra para ver la hoja, sin recordarlo.
  alCerrarTrasUsar: () => void
  panel: PropsDelPanelDeAyuda
  children: ReactNode
}

// Dónde va la ayuda al cotizar: desde 1280 px, al costado de la hoja (una grilla con un `<aside>` pegajoso, dibujado en el servidor con `hidden xl:block`:
// no salta al hidratar); más angosto, un `Drawer` a la derecha (a lo ancho en el celular) que se monta sólo después de hidratar y se cierra al poner una
// cifra. La hoja es siempre el mismo primer hijo de la grilla: abrir o cerrar no la remonta.
export function LugarDeLaAyuda({ abierta, alCerrar, alCerrarTrasUsar, panel, children }: Props) {
  const ancha = useConsultaDeMedios(ANCHA)
  const hidratada = useSyncExternalStore(
    SIN_SUSCRIPCION,
    () => true,
    () => false,
  )
  const enElDrawer = hidratada && !ancha
  const montarElDrawer = useAbiertoAlgunaVez(abierta && enElDrawer)
  const { uso } = panel
  const usoEnElDrawer: UsoDelPanel | null = uso && {
    ...uso,
    alUsar: (origen, monto) => {
      const puso = uso.alUsar(origen, monto)
      if (puso) alCerrarTrasUsar()
      return puso
    },
  }
  return (
    <>
      <div
        className={cn(
          'grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4',
          abierta && 'xl:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]',
        )}
      >
        {children}
        {abierta ? (
          <aside
            id={ID_DE_LA_AYUDA}
            aria-label={TITULO}
            className="sticky top-[calc(var(--alto-de-la-barra)+1rem)] hidden max-h-[calc(100dvh-var(--alto-de-la-barra)-2rem)] min-w-0 overflow-y-auto rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4 xl:block"
          >
            {enElDrawer ? null : <PanelDeAyudaDiferido {...panel} />}
          </aside>
        ) : null}
      </div>
      {montarElDrawer ? (
        <Drawer
          abierto={abierta && enElDrawer}
          alCerrar={alCerrar}
          titulo={TITULO}
          lado="right"
          ancho="estrecho"
        >
          <PanelDeAyudaDiferido {...panel} uso={usoEnElDrawer} />
        </Drawer>
      ) : null}
    </>
  )
}
