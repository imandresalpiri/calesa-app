'use client'

import type { CSSProperties } from 'react'
import { COLOR_TINTA } from '@/shared/config/app'
import { FONDO_AUTOMATICO } from '../../../entities/tarjeta/estilo-de-la-celda'
import type { Geometria } from '../../../entities/tarjeta/geometria-de-la-tarjeta'
import { useEscalaDeLaTarjeta } from '../hooks/use-escala-de-la-tarjeta'
import { CeldaDeLaTarjeta } from './celda-de-la-tarjeta'

const NOTA = 'self-center text-center text-(length:--text-sm) text-(--color-ink-soft)'

// La muestra del panel del editor: lo elegido dibujado como en la tarjeta (`<CeldaDeLaTarjeta>`), achicado hasta entrar entero en la caja que le da el panel (nunca
// agranda). La caja manda: su tamaño no depende de lo que se dibuja. Una fila que su regla oculta lo dice. No se llama «Tarjeta de la cotización»: es un recorte.
export function MuestraDelLienzo({ geometria }: { geometria: Geometria }) {
  const { ref, escala } = useEscalaDeLaTarjeta(geometria.ancho, 0, geometria.alto)
  const entera = {
    width: geometria.ancho,
    height: geometria.alto,
    transform: escala === 1 ? undefined : `scale(${String(escala)})`,
    background: FONDO_AUTOMATICO,
    '--color-ink': COLOR_TINTA,
  } as CSSProperties
  return (
    <div ref={ref} className="grid h-full w-full min-w-0 justify-items-center [contain:size]">
      {geometria.porOmision ? (
        <p className={NOTA}>Sin muestra con esta referencia.</p>
      ) : geometria.alto === 0 ? (
        <p className={NOTA}>Oculta con esta referencia.</p>
      ) : (
        <div
          role="group"
          aria-label="Muestra"
          className="relative self-center overflow-hidden ring-1 ring-(--color-line)"
          style={{ width: geometria.ancho * escala, height: geometria.alto * escala }}
        >
          <div className="absolute top-0 left-0 origin-top-left" style={entera}>
            {geometria.celdas.map((c) => (
              <CeldaDeLaTarjeta key={c.id} celda={c} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
