'use client'

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Aviso } from './aviso'
import { Button } from './button'
import { Input } from './input'
import { Label } from './label'
import { Modal } from './modal'
import { useEnLinea } from './use-en-linea'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Lo que hace confirmar. Si devuelve una promesa, el botón no vuelve a responder hasta que termina: un doble
  // clic o un Enter repetido llegan antes de que `enCurso` cambie.
  alConfirmar: () => Promise<unknown> | void
  // «Eliminar el rol Logística»: la acción y el nombre del objeto, nunca «¿Estás seguro?».
  titulo: string
  // Qué se pierde y que no se puede deshacer.
  descripcion: string
  etiquetaConfirmar: string
  enCurso?: boolean
  // Para lo masivo e irreversible: hay que tipear esta palabra para habilitar el botón.
  palabraClave?: string
  // No se puede confirmar ahora (sin conexión): el diálogo sigue abierto y lo dice en `children`.
  deshabilitado?: boolean
  // A dónde vuelve el foco al cerrar (el botón que lo abrió, si la URL abre el diálogo y el botón se redibujó).
  focoAlCerrar?: ComponentProps<typeof Modal>['focoAlCerrar']
  // Una tercera salida que no destruye («Guardar y seguir», junto a «Descartar»): el botón principal, a la derecha de la confirmación. Mismas
  // reglas que ella: no responde dos veces ni sin conexión.
  alternativa?: {
    etiqueta: string
    alElegir: () => Promise<unknown> | void
    deshabilitada?: boolean
  }
  // Lo que pasó con el intento (sin conexión, otra persona lo cambió): un `<Aviso>` dentro del
  // diálogo, que no se cierra hasta que la persona decide.
  children?: ReactNode
}

// Los botones del pie miden 44 px en el celular (`ui.md`) y vuelven a 36 desde `md` (4-102).
const TACTIL = 'min-h-11 md:min-h-9'

type PropsDelPie = {
  alCancelar: () => void
  alConfirmar: () => Promise<unknown> | void
  // Corre lo elegido de a una vez y sólo con conexión.
  hacer: (que: () => Promise<unknown> | void) => void
  etiquetaConfirmar: string
  enCurso: boolean
  // Ahora no se puede confirmar: sin conexión, `deshabilitado` o falta la palabra.
  sinConfirmar: boolean
  alternativa: Props['alternativa']
}

function PieDeConfirmar({
  alCancelar,
  alConfirmar,
  hacer,
  etiquetaConfirmar,
  enCurso,
  sinConfirmar,
  alternativa,
}: PropsDelPie) {
  return (
    <>
      <Button variant="outline" className={TACTIL} onClick={alCancelar} disabled={enCurso}>
        Cancelar
      </Button>
      <Button
        variant="destructive"
        className={TACTIL}
        onClick={() => {
          hacer(alConfirmar)
        }}
        disabled={enCurso || sinConfirmar}
      >
        {etiquetaConfirmar}
      </Button>
      {alternativa ? (
        <Button
          className={TACTIL}
          onClick={() => {
            hacer(alternativa.alElegir)
          }}
          disabled={enCurso || sinConfirmar || alternativa.deshabilitada === true}
        >
          {alternativa.etiqueta}
        </Button>
      ) : null}
    </>
  )
}

// Confirmación de lo irreversible. Lo reversible no pasa por acá: se hace y se ofrece «Deshacer»
// (`avisarConDeshacer`). Nunca `window.confirm`. Tiene su URL (`?panel=`, `usePanelPorUrl()`): quien lo usa
// calcula `abierto` de ella (`scripts/guardas/confirmar-con-url.test.ts` lo exige).
//
// Mientras actúa no se cierra con Esc, la ✕ ni el clic afuera (el pedido en vuelo podría volver con el
// diálogo cerrado); sin conexión lo dice adentro y no deja confirmar.
export function Confirmar({
  abierto,
  alCerrar,
  alConfirmar,
  titulo,
  descripcion,
  etiquetaConfirmar,
  enCurso = false,
  palabraClave,
  deshabilitado = false,
  focoAlCerrar,
  alternativa,
  children,
}: Props) {
  const idCampo = useId()
  const enLinea = useEnLinea()
  const [tipeado, setTipeado] = useState('')
  const enVuelo = useRef(false)
  const falta = palabraClave !== undefined && tipeado.trim() !== palabraClave

  function hacer(que: () => Promise<unknown> | void) {
    if (enVuelo.current || !enLinea) {
      return
    }
    enVuelo.current = true
    void Promise.resolve(que()).finally(() => {
      enVuelo.current = false
    })
  }

  function cerrar() {
    setTipeado('')
    alCerrar()
  }

  return (
    <Modal
      abierto={abierto}
      alCerrar={cerrar}
      titulo={titulo}
      descripcion={descripcion}
      bloqueado={enCurso}
      focoAlCerrar={focoAlCerrar}
      pie={
        <PieDeConfirmar
          alCancelar={cerrar}
          alConfirmar={alConfirmar}
          hacer={hacer}
          etiquetaConfirmar={etiquetaConfirmar}
          enCurso={enCurso}
          sinConfirmar={falta || deshabilitado || !enLinea}
          alternativa={alternativa}
        />
      }
    >
      {enLinea ? null : (
        <Aviso tono="aviso">
          No hay conexión. No se hizo nada: vuelve a intentar cuando vuelva.
        </Aviso>
      )}
      {children}
      {palabraClave !== undefined ? (
        <div className="grid gap-2">
          <Label htmlFor={idCampo}>Para confirmar, escribir «{palabraClave}»</Label>
          <Input
            id={idCampo}
            value={tipeado}
            autoComplete="off"
            onChange={(evento) => {
              setTipeado(evento.target.value)
            }}
          />
        </div>
      ) : null}
    </Modal>
  )
}
