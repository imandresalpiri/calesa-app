'use client'

import { useEffect, useId, useState, type KeyboardEvent, type RefObject } from 'react'
import { TOPE_DE_LO_CARGADO } from '@/shared/lib/paginacion'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import { Button } from '@/shared/ui/button'
import { EstadoDeLaLista } from '@/shared/ui/lista-para-elegir/estado-de-la-lista'
import { opcionTras } from '@/shared/ui/lista-para-elegir/opcion-tras'
import type { VehiculoParaDeclarar } from '../../../entities/aduana/para-elegir'
import type { VehiculosParaDeclarar } from '../hooks/use-vehiculos-para-declarar'
import { FilaParaDeclarar } from './fila-para-declarar'

type Props = {
  lista: VehiculosParaDeclarar
  refDeLaLista: RefObject<HTMLUListElement | null>
  marcados: ReadonlySet<string>
  motivoDe: (vehiculo: VehiculoParaDeclarar) => string | null
  alAlternar: (id: string) => void
}

function Vacio({ lista }: { lista: VehiculosParaDeclarar }) {
  return (
    <>
      <p>
        {lista.buscado === null
          ? lista.soloSinDeclaracion
            ? 'No hay vehículos sin declaración en una fase que permita aduana.'
            : 'No hay vehículos en una fase que permita aduana.'
          : `No hay vehículos con «${lista.buscado}»`}
      </p>
      {lista.soloSinDeclaracion ? (
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-11 whitespace-normal"
          onClick={() => {
            lista.filtrar(false)
          }}
        >
          Ver también los que ya tienen declaración
        </Button>
      ) : null}
    </>
  )
}

// La opción que recorre el teclado, de una consulta: con otra búsqueda se vuelve al principio.
function useActiva(consulta: unknown) {
  const [marca, setMarca] = useState<{ de: unknown; indice: number } | null>(null)
  return [
    marca !== null && marca.de === consulta ? marca.indice : -1,
    (indice: number) => {
      setMarca({ de: consulta, indice })
    },
  ] as const
}

function PieDeLaLista({ lista }: { lista: VehiculosParaDeclarar }) {
  if (lista.enElTope) {
    return (
      <div className="p-2">
        <AvisoDeTope
          texto={`Se muestran ${String(TOPE_DE_LO_CARGADO)}.`}
          camino="Escribe para acotar."
        />
      </div>
    )
  }
  return lista.hayMas ? (
    <div className="grid justify-items-center gap-1 p-2">
      {lista.falloAlVerMas ? (
        <p role="alert" className="text-(length:--text-sm) text-(--color-peligro-ink)">
          No se pudo cargar
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        disabled={lista.leyendoMas}
        onClick={lista.verMas}
      >
        {lista.leyendoMas ? 'Cargando…' : 'Ver más'}
      </Button>
    </div>
  ) : null
}

// La lista de vehículos para sumar, de varios a la vez (`aria-multiselectable`): clic o Espacio marcan, ↑ ↓ recorren. Ocupa el alto que le dejan y se desplaza sola.
export function ListaParaDeclarar({ lista, refDeLaLista, marcados, motivoDe, alAlternar }: Props) {
  const id = useId()
  const idDe = (i: number) => `${id}-${String(i)}`
  const [activa, setActiva] = useActiva(lista.consulta)
  const idActiva = activa >= 0 && activa < lista.filas.length ? idDe(activa) : undefined
  useEffect(() => {
    if (idActiva) {
      document.getElementById(idActiva)?.scrollIntoView({ block: 'nearest' })
    }
  }, [idActiva])

  function alternar(indice: number) {
    const fila = lista.filas[indice]
    if (fila && motivoDe(fila) === null) {
      alAlternar(fila.id)
    }
  }

  function teclear(evento: KeyboardEvent) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      setActiva(opcionTras(evento.key, activa, lista.filas.length))
    } else if (evento.key === ' ' || evento.key === 'Enter') {
      evento.preventDefault()
      alternar(activa)
    }
  }

  return (
    <div className="min-h-40 flex-1 overflow-y-auto rounded-(--radius-md) border border-(--color-line-strong) bg-(--color-surface)">
      <ul
        ref={refDeLaLista}
        role="listbox"
        aria-label="Vehículos para agregar"
        aria-multiselectable
        aria-busy={lista.esperando}
        aria-activedescendant={idActiva}
        tabIndex={0}
        className="group/lista grid content-start p-1 outline-none focus-visible:shadow-(--shadow-focus)"
        onKeyDown={teclear}
        onFocus={() => {
          if (activa < 0 && lista.filas.length > 0) {
            setActiva(0)
          }
        }}
      >
        {lista.filas.map((vehiculo, i) => (
          <FilaParaDeclarar
            key={vehiculo.id}
            id={idDe(i)}
            vehiculo={vehiculo}
            marcada={marcados.has(vehiculo.id)}
            activa={i === activa}
            motivo={motivoDe(vehiculo)}
            alTocar={() => {
              setActiva(i)
              alternar(i)
            }}
          />
        ))}
      </ul>
      <EstadoDeLaLista
        error={lista.error}
        hayFilas={lista.filas.length > 0}
        esperando={lista.esperando}
        vacio={<Vacio lista={lista} />}
        alReintentar={lista.reintentar}
      />
      <PieDeLaLista lista={lista} />
    </div>
  )
}
