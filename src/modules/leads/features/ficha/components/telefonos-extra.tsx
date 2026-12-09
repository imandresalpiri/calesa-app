'use client'

import { cn } from 'cn'
import { PlusIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { useLayoutEffect, useRef, type ComponentType, type RefObject } from 'react'
import { RUTAS } from '@/shared/lib/rutas'
import { Button } from '@/shared/ui/button'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useApertura } from '@/shared/ui/use-apertura'
import { PANEL_DE_TELEFONOS } from '../../../entities/paneles-de-la-configuracion'
import type { TelefonoExtra } from '../../../entities/ficha'
import type { LeadDeTelefonos } from '../../../entities/telefonos'
import { useTelefonosExtra } from '../hooks/use-telefonos-extra'
import { ModalDeExtraDiferido } from './diferidos'
import { FilaDeExtra } from './fila-de-extra'

type Props = {
  lead: LeadDeTelefonos
  // Cartera y `leads.telefonos_extra.editar`: agregar, rotular y quitar. Sin esto sólo se leen.
  puedeAdministrar: boolean
  // El modal «Agregar teléfono» y su URL: `useAgregarExtraEnPanel()` (`?extra=nuevo`) en el panel de edición de la ficha.
  apertura: { abierto: boolean; abrir: () => void; cerrar: () => void }
  // `leads.configurar`: con el máximo pasado o alcanzado, el enlace a donde se cambia.
  puedeConfigurar: boolean
  // Algo cambió en la lista: quien muestra el lead de afuera lo vuelve a leer.
  alCambiar?: () => void
  // Dentro de un modal («Editar lead») ningún otro modal se abre encima: «Agregar teléfono» se dibuja en el lugar con este formulario.
  enElLugar?: EnElLugar
}

export type EnElLugar = {
  Formulario: ComponentType<AltaEnElLugar>
  // Hay algo escrito y sin agregar.
  alEscribir: (hayAlgo: boolean) => void
}

export type AltaEnElLugar = {
  lead: LeadDeTelefonos
  extras: readonly TelefonoExtra[]
  guardar: ReturnType<typeof useTelefonosExtra>['guardar']
  alCerrar: () => void
  alEscribir: (hayAlgo: boolean) => void
}

type PropsDeAgregar = Omit<Props, 'puedeAdministrar' | 'alCambiar'> & {
  telefonos: ReturnType<typeof useTelefonosExtra>
}

// Por qué no se agrega otro y, con permiso, adónde se cambia el máximo.
function MotivoDelTope({ motivo, puedeConfigurar }: { motivo: string; puedeConfigurar: boolean }) {
  return (
    <span id="agregar-telefono-motivo" className="text-(length:--text-xs) text-(--color-ink-soft)">
      {motivo}
      {puedeConfigurar ? (
        <>
          {' '}
          <Link
            href={`${RUTAS.configuracionDeLeads}?panel=${PANEL_DE_TELEFONOS}` as Route}
            className="font-medium underline underline-offset-2"
          >
            Cambiar el máximo
          </Link>
        </>
      ) : null}
    </span>
  )
}

// Al irse el formulario escrito en el lugar (se agregó o se canceló), el foco vuelve a «Agregar teléfono» si quedó sin dueño. En el mismo
// cambio en que el botón reaparece: más tarde el diálogo ya se lo habría llevado.
function useFocoAlTerminar(abierto: boolean, boton: RefObject<HTMLButtonElement | null>) {
  const estaba = useRef(abierto)
  useLayoutEffect(() => {
    const activo = document.activeElement
    const sinDueno = activo === document.body || activo?.getAttribute('role') === 'dialog'
    if (estaba.current && !abierto && sinDueno) {
      boton.current?.focus()
    }
    estaba.current = abierto
  }, [abierto, boton])
}

// «Agregar teléfono» y lo que abre.
function AgregarTelefono({
  lead,
  apertura,
  puedeConfigurar,
  enElLugar,
  telefonos,
}: PropsDeAgregar) {
  const boton = useRef<HTMLButtonElement>(null)
  const abierto = !telefonos.topeAlcanzado && apertura.abierto
  const montar = useAbiertoAlgunaVez(abierto)
  const aperturaDelModal = useApertura(abierto)
  useFocoAlTerminar(Boolean(enElLugar) && abierto, boton)
  const delAlta = { lead, extras: telefonos.extras, guardar: telefonos.guardar }
  return (
    <li>
      <div className={cn('flex flex-wrap items-center gap-x-2', enElLugar && abierto && 'hidden')}>
        <Button
          ref={boton}
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 md:min-h-8"
          disabled={telefonos.topeAlcanzado}
          aria-describedby={telefonos.topeAlcanzado ? 'agregar-telefono-motivo' : undefined}
          onClick={apertura.abrir}
        >
          <PlusIcon aria-hidden />
          Agregar teléfono
        </Button>
        {telefonos.topeAlcanzado ? (
          <MotivoDelTope motivo={telefonos.motivoDelTope} puedeConfigurar={puedeConfigurar} />
        ) : null}
      </div>
      {enElLugar && abierto ? (
        <enElLugar.Formulario
          {...delAlta}
          alCerrar={apertura.cerrar}
          alEscribir={enElLugar.alEscribir}
        />
      ) : null}
      {!enElLugar && montar ? (
        <ModalDeExtraDiferido
          key={aperturaDelModal}
          {...delAlta}
          boton={boton}
          abierto={abierto}
          alCerrar={apertura.cerrar}
        />
      ) : null}
    </li>
  )
}

// Los teléfonos extra de un lead (las filas bajo el principal), con «Agregar teléfono» al final cuando se pueden administrar: abre un
// modal (o, con `enElLugar`, el formulario ahí mismo) con su URL, que sin permiso o con el máximo de la empresa no se abre ni escribiéndola a mano. Una petición por acción; la lista
// de la respuesta reemplaza a la de la pantalla. Con el máximo alcanzado dice por qué no se agrega; si el máximo se bajó después y el
// lead tiene de más, dice cuántos quitar (los suyos quedan).
export function TelefonosExtra({ puedeAdministrar, alCambiar, ...resto }: Props) {
  const telefonos = useTelefonosExtra(resto.lead, alCambiar)
  const acciones = puedeAdministrar
    ? { guardar: telefonos.guardar, quitar: telefonos.quitar, enCurso: telefonos.enCurso }
    : null
  return (
    <>
      {telefonos.extras.map((extra) => (
        <FilaDeExtra
          key={extra.id}
          extra={extra}
          codigoDePais={resto.lead.telefonoCc}
          llamable={resto.lead.enCartera}
          acciones={acciones}
        />
      ))}
      {puedeAdministrar ? <AgregarTelefono {...resto} telefonos={telefonos} /> : null}
    </>
  )
}
