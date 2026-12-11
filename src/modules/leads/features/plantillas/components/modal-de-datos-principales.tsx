'use client'

import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import { BotonesDeOrden } from '@/shared/ui/lista-de-catalogo/botones-de-orden'
import { useFocoTrasMover } from '@/shared/ui/lista-de-catalogo/use-foco-tras-mover'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { useApertura } from '@/shared/ui/use-apertura'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import {
  MOTIVO_DEL_TOPE,
  NOTA_DE_LA_CABECERA,
  TOPE_DE_DATOS_PRINCIPALES,
  type OpcionDePrincipal,
} from '../../../entities/datos-principales'
import { useModalDeDatosPrincipales } from '../hooks/use-modal-de-datos-principales'

const PREFIJO = 'dato-principal'
const TITULO = 'text-(length:--text-sm) font-medium text-(--color-ink-soft)'
const NOTA = 'text-(length:--text-sm) text-(--color-ink-faint)'

type Props = {
  abierto: boolean
  alCerrar: () => void
  datosPrincipales: AjustesDeLeads['datosPrincipales']
  opciones: readonly OpcionDePrincipal[]
}

type Modal = ReturnType<typeof useModalDeDatosPrincipales>

// «Datos principales de la ficha» (`?panel=datos-principales`): hasta 4 datos, en orden, que la ficha muestra debajo de las notas. Cada
// apertura empieza de lo guardado.
export function ModalDeDatosPrincipales(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDeDatosPrincipales key={apertura} {...props} />
}

function FormularioDeDatosPrincipales({ abierto, alCerrar, datosPrincipales, opciones }: Props) {
  const modal = useModalDeDatosPrincipales({ datosPrincipales, opciones, abierto, alCerrar })
  useFocoTrasMover(PREFIJO, modal.movimiento)
  return (
    <ModalDeFormulario
      id="datos-principales"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Datos principales de la ficha"
      descripcion="Se muestran en la ficha de cada lead debajo de las notas, en este orden. Sin ninguno, la ficha muestra las notas y «Ver más»."
      formulario={modal.formulario}
      detalleDelConflicto="Lo que elegiste sigue acá."
    >
      <p className={NOTA}>{NOTA_DE_LA_CABECERA}</p>
      <Elegidos modal={modal} />
      <ParaElegir modal={modal} />
    </ModalDeFormulario>
  )
}

// Lo elegido, en su orden: Subir/Bajar y «Quitar» por fila. El rechazo de la base («Ese dato ya no está…») se dice debajo.
function Elegidos({ modal }: { modal: Modal }) {
  const id = useId()
  const idDelMotivo = `${id}-motivo`
  return (
    <section aria-labelledby={id} className="grid gap-2">
      <h3 id={id} className={TITULO}>
        En la ficha ({modal.elegidos.length} de {TOPE_DE_DATOS_PRINCIPALES})
      </h3>
      {modal.elegidos.length === 0 ? (
        <p className={NOTA}>Ninguno.</p>
      ) : (
        <ol className="grid gap-1" aria-describedby={modal.motivo ? idDelMotivo : undefined}>
          {modal.elegidos.map((dato, indice) => (
            <li
              key={dato.clave}
              className="flex min-h-11 items-center gap-2 rounded-(--radius-control) border border-(--color-line) py-1 pr-1 pl-3 md:min-h-9"
            >
              <span aria-hidden className={`w-4 shrink-0 tabular-nums ${NOTA}`}>
                {indice + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-(--color-ink)">{dato.etiqueta}</span>
              <BotonesDeOrden
                prefijo={PREFIJO}
                id={dato.clave}
                nombre={dato.etiqueta}
                puedeSubir={indice > 0}
                puedeBajar={indice < modal.elegidos.length - 1}
                alMover={(direccion) => {
                  modal.mover(dato.clave, direccion)
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 md:min-h-8"
                aria-label={`Quitar ${dato.etiqueta}`}
                onClick={() => {
                  modal.quitar(dato.clave)
                }}
              >
                Quitar
              </Button>
            </li>
          ))}
        </ol>
      )}
      {modal.motivo ? (
        <p
          id={idDelMotivo}
          role="alert"
          className="text-(length:--text-sm) text-(--color-peligro-ink)"
        >
          {modal.motivo}
        </p>
      ) : null}
    </section>
  )
}

// Lo que falta elegir, en el orden de las opciones: «Agregar» suma al final. Con 4, todos apagados y el motivo a la vista.
function ParaElegir({ modal }: { modal: Modal }) {
  const id = useId()
  const idDelTope = `${id}-tope`
  const lleno = modal.elegidos.length >= TOPE_DE_DATOS_PRINCIPALES
  return (
    <section aria-labelledby={id} className="grid gap-2">
      <h3 id={id} className={TITULO}>
        Para elegir
      </h3>
      {modal.paraElegir.length === 0 ? (
        <p className={NOTA}>Ya elegiste todos.</p>
      ) : (
        <>
          <p
            id={idDelTope}
            className={lleno ? 'text-(length:--text-sm) text-(--color-ink-soft)' : NOTA}
          >
            {lleno ? MOTIVO_DEL_TOPE : `Hasta ${String(TOPE_DE_DATOS_PRINCIPALES)}.`}
          </p>
          <ul className="flex flex-wrap gap-2">
            {modal.paraElegir.map((opcion) => (
              <li key={opcion.clave}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 md:min-h-8"
                  aria-label={`Agregar ${opcion.etiqueta}`}
                  aria-describedby={lleno ? idDelTope : undefined}
                  disabled={lleno}
                  onClick={() => {
                    modal.sumar(opcion.clave)
                  }}
                >
                  + {opcion.etiqueta}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
