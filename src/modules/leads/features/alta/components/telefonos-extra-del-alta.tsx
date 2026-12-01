'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import { useEffect, useId, useRef, type RefObject } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { motivoDeTope } from '../../../entities/telefonos'
import {
  claveDeTelefonoExtra,
  type TelefonoExtraDelAlta,
} from '../../../entities/telefonos-extra-del-alta'

type Props = {
  extras: readonly TelefonoExtraDelAlta[]
  errores: Record<string, string>
  // `ajustes_leads.telefonos_extra_maximo`: con 0 (o sin `leads.telefonos_extra.editar`) esto no se dibuja.
  maximo: number
  deshabilitado: boolean
  agregar: () => string
  cambiar: (indice: number, telefono: string) => void
  quitar: (indice: number) => void
}

const idDeLaFila = (id: string) => `lead-telefono-extra-${id}`

type PropsDeLaFila = {
  extra: TelefonoExtraDelAlta
  indice: number
  error: string | undefined
  deshabilitado: boolean
  alCambiar: (telefono: string) => void
  alQuitar: () => void
}

// Un teléfono extra: el número (con su motivo debajo) y «Quitar», de 44 px en el celular.
function FilaDeExtra({ extra, indice, error, deshabilitado, alCambiar, alQuitar }: PropsDeLaFila) {
  const idDelError = `${idDeLaFila(extra.id)}-error`
  const numero = String(indice + 1)
  return (
    <li className="grid min-w-0 gap-1">
      <div className="flex items-center gap-2">
        <Input
          id={idDeLaFila(extra.id)}
          name={claveDeTelefonoExtra(indice)}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          aria-label={`Teléfono extra ${numero}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idDelError : undefined}
          className="h-11 min-w-0 flex-1 md:h-9"
          value={extra.telefono}
          onChange={(evento) => {
            alCambiar(evento.target.value)
          }}
          disabled={deshabilitado}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-[44px] shrink-0 md:size-9"
          aria-label={`Quitar el teléfono extra ${numero}`}
          onClick={alQuitar}
          disabled={deshabilitado}
        >
          <XIcon aria-hidden />
        </Button>
      </div>
      {error ? (
        <p id={idDelError} className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {error}
        </p>
      ) : null}
    </li>
  )
}

type PropsDeAgregar = {
  boton: RefObject<HTMLButtonElement | null>
  maximo: number
  alTope: boolean
  deshabilitado: boolean
  alAgregar: () => void
}

// «Agregar teléfono»: al llegar al tope queda apagado y dice por qué, a la vista.
function AgregarExtra({ boton, maximo, alTope, deshabilitado, alAgregar }: PropsDeAgregar) {
  const idDelTope = useId()
  return (
    <div className="grid justify-items-start gap-1">
      <Button
        ref={boton}
        type="button"
        variant="outline"
        size="sm"
        className="min-h-[44px] md:min-h-8"
        onClick={alAgregar}
        disabled={deshabilitado || alTope}
        aria-describedby={alTope ? idDelTope : undefined}
      >
        <PlusIcon aria-hidden />
        Agregar teléfono
      </Button>
      {alTope ? (
        <p id={idDelTope} className="text-(length:--text-sm) text-(--color-ink-soft)">
          {motivoDeTope(maximo)}
        </p>
      ) : null}
    </div>
  )
}

// Los teléfonos extra del lead, en «Contacto»: una fila por número con «Quitar» y, debajo, «Agregar teléfono». No se verifican al tipear:
// un choque con otro lead lo dice la base al guardar, junto a su fila. Agregar lleva el foco al teléfono nuevo; quitar, a «Agregar
// teléfono». La etiqueta del número se pone después, en la ficha.
export function TelefonosExtraDelAlta({
  extras,
  errores,
  maximo,
  deshabilitado,
  agregar,
  cambiar,
  quitar,
}: Props) {
  const titulo = useId()
  const agregarRef = useRef<HTMLButtonElement>(null)
  // A qué llevar el foco cuando React termine de dibujar: la fila nueva o «Agregar teléfono».
  const enfocar = useRef<string | null>(null)
  useEffect(() => {
    if (enfocar.current === null) {
      return
    }
    const destino =
      enfocar.current === ''
        ? agregarRef.current
        : document.getElementById(idDeLaFila(enfocar.current))
    enfocar.current = null
    destino?.focus()
  })
  return (
    <div role="group" aria-labelledby={titulo} className="grid gap-2">
      <p id={titulo} className="text-(length:--text-sm) font-medium text-(--color-ink)">
        Teléfonos extra
      </p>
      {extras.length > 0 ? (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {extras.map((extra, i) => (
            <FilaDeExtra
              key={extra.id}
              extra={extra}
              indice={i}
              error={errores[claveDeTelefonoExtra(i)]}
              deshabilitado={deshabilitado}
              alCambiar={(telefono) => {
                cambiar(i, telefono)
              }}
              alQuitar={() => {
                enfocar.current = ''
                quitar(i)
              }}
            />
          ))}
        </ul>
      ) : null}
      <AgregarExtra
        boton={agregarRef}
        maximo={maximo}
        alTope={extras.length >= maximo}
        deshabilitado={deshabilitado}
        alAgregar={() => {
          enfocar.current = agregar()
        }}
      />
    </div>
  )
}
