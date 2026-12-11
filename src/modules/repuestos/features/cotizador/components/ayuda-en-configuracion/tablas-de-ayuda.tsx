'use client'

import { PlusIcon } from 'lucide-react'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import { Button } from '@/shared/ui/button'
import { EstadoVacio } from '@/shared/ui/estados/estado-vacio'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { TOPE_DE_TABLAS_DE_AYUDA, type TablaDeAyuda } from '../../../../entities/cotizador/ayuda'
import { useModalDeTablaDeAyuda } from '../../hooks/use-modal-de-tabla-de-ayuda'
import { useMoverTablaDeAyuda } from '../../hooks/use-mover-tabla-de-ayuda'
import { ModalDeTablaDeAyudaDiferido } from '../diferidos'
import { TarjetaDeTablaDeAyuda } from './tarjeta-de-tabla-de-ayuda'

type Props = {
  tablas: readonly TablaDeAyuda[]
  hayMas: boolean
  // Los códigos de las monedas activas, en su orden: una tabla nueva elige una.
  monedasActivas: readonly string[]
}

const ID_DEL_MOTIVO = 'agregar-tabla-de-ayuda-motivo'

function motivoParaNoAgregar(cuantas: number, hayMas: boolean, monedas: number): string | null {
  if (cuantas >= TOPE_DE_TABLAS_DE_AYUDA || hayMas) {
    return `Ya hay ${String(TOPE_DE_TABLAS_DE_AYUDA)} tablas de ayuda: renombra y reusa una desactivada.`
  }
  return monedas === 0 ? 'Activa una moneda para agregar tablas de ayuda.' : null
}

// La sección «Ayuda al cotizar» de Repuestos › Configuración › «Cotizador»: las tablas de precios de referencia de la empresa, en su orden (el del
// panel de la hoja), también las desactivadas. Cada una se edita en su modal; «Subir» y «Bajar» van en su «⋯».
export function TablasDeAyuda({ tablas, hayMas, monedasActivas }: Props) {
  const modal = useModalDeTablaDeAyuda(tablas)
  const movida = useMoverTablaDeAyuda()
  const montar = useAbiertoAlgunaVez(modal.abierto)
  const motivo = motivoParaNoAgregar(tablas.length, hayMas, monedasActivas.length)
  return (
    <section aria-labelledby="ayuda-al-cotizar" className="grid gap-4">
      <div className="grid gap-1">
        <h2
          id="ayuda-al-cotizar"
          className="text-(length:--text-lg) font-semibold text-(--color-ink)"
        >
          Ayuda al cotizar
        </h2>
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          Tablas de precios de referencia que se ven junto a la hoja al cotizar, en las cotizaciones
          de su moneda. No cambian la fórmula.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="h-11 md:h-8"
          disabled={motivo !== null}
          aria-describedby={motivo ? ID_DEL_MOTIVO : undefined}
          onClick={() => {
            modal.abrir(null)
          }}
        >
          <PlusIcon aria-hidden />
          Agregar tabla de ayuda
        </Button>
        {motivo ? (
          <span id={ID_DEL_MOTIVO} className="text-(length:--text-sm) text-(--color-ink-soft)">
            {motivo}
          </span>
        ) : null}
      </div>
      {tablas.length === 0 ? (
        <EstadoVacio
          compacto
          titulo="Sin tablas de ayuda: agrega la primera para tenerla a mano al cotizar."
        />
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {tablas.map((tabla, i) => (
            <TarjetaDeTablaDeAyuda
              key={tabla.id}
              tabla={tabla}
              primera={i === 0}
              ultima={i === tablas.length - 1}
              moviendo={movida.enCurso}
              alEditar={() => {
                modal.abrir(tabla.id)
              }}
              alMover={(hacia) => {
                void movida.mover(tabla, hacia)
              }}
            />
          ))}
        </ul>
      )}
      {hayMas ? (
        <AvisoDeTope
          texto={`Se muestran las primeras ${String(TOPE_DE_TABLAS_DE_AYUDA)} tablas.`}
        />
      ) : null}
      {montar ? (
        <ModalDeTablaDeAyudaDiferido
          key={modal.apertura}
          abierto={modal.abierto}
          alCerrar={modal.cerrar}
          tabla={modal.tabla}
          monedasActivas={monedasActivas}
          noDisponible={modal.noDisponible}
        />
      ) : null}
    </section>
  )
}
