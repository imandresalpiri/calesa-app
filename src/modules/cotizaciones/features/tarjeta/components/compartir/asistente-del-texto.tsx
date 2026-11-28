'use client'

import { SparklesIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import {
  accionDelAsistente,
  esCausaDelAsistente,
  LARGO_MAXIMO_INSTRUCCION_DEL_ASISTENTE,
} from '@/modules/empresa/client'
import type { ErrorApp } from '@/shared/lib/errores'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { PistaDeDesborde } from '@/shared/ui/pista-de-desborde'
import { useDesborde } from '@/shared/ui/use-desborde'
import type { SituacionParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'
import { MOTIVO_ASISTENTE_REDACTANDO } from '../../../../entities/tarjeta/compartir/motivos-del-boton'
import type { useAsistenteDelTexto } from '../../hooks/use-asistente-del-texto'

const ID_DE_LA_INSTRUCCION = 'compartir-cotizacion-instruccion'
const ID_DEL_MOTIVO = 'compartir-cotizacion-asistente-motivo'
const NO_CONFIGURADO = 'El asistente no está configurado.'
const BOTON = 'min-h-11 shrink-0 md:min-h-8'
const ENLACE = 'underline underline-offset-2 hover:text-(--color-ink)'

type Estado = ReturnType<typeof useAsistenteDelTexto>

type Props = {
  asistente: SituacionParaCompartir['asistente']
  puedeConfigurar: boolean
  estado: Estado
  // Lo que va primero en la tira: «Volver al texto base» (o, con el Modo Live, su motivo).
  antes: ReactNode
}

// Adónde lleva una causa del asistente y cómo se nombra: a Integraciones, en otra pestaña (el envío a medio armar se queda).
function salidaDeLaCausa(causa: unknown): { ruta: string; etiqueta: string } | null {
  if (!esCausaDelAsistente(causa)) return null
  const accion = accionDelAsistente(causa, { enIntegraciones: false })
  return accion.tipo === 'ir' ? { ruta: accion.ruta, etiqueta: accion.etiqueta } : null
}

function EnlaceAIntegraciones({ causa }: { causa: unknown }) {
  const salida = salidaDeLaCausa(causa)
  if (salida === null) return null
  return (
    <>
      {' '}
      <a href={salida.ruta} target="_blank" rel="noopener" className={ENLACE}>
        {salida.etiqueta}
      </a>
    </>
  )
}

// La tira de una fila que se desplaza de costado: no crece con los atajos.
function Tira({ children }: { children: ReactNode }) {
  const lista = useRef<HTMLDivElement | null>(null)
  const desborde = useDesborde(lista)
  return (
    <div className="relative min-w-0">
      <div
        ref={lista}
        className="flex min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain"
      >
        {children}
      </div>
      <PistaDeDesborde {...desborde} />
    </div>
  )
}

// El renglón reservado del asistente: el error de lo último que se pidió (con lo que lo destraba), mientras redacta o por qué no se puede pedir.
function Renglon({ error, estado }: { error: ErrorApp | null; estado: Estado }) {
  const texto = estado.redactando ? MOTIVO_ASISTENTE_REDACTANDO : (error?.mensaje ?? estado.motivo)
  return (
    <p
      id={ID_DEL_MOTIVO}
      role="status"
      className="min-h-[1lh] text-(length:--text-sm) text-(--color-ink-faint)"
    >
      {texto}
      {estado.redactando || error === null ? null : <EnlaceAIntegraciones causa={error.causa} />}
    </p>
  )
}

// La instrucción libre: Enter o «Reescribir». Sin `<form>`: el panel no guarda nada tipeado (`scripts/guardas/modales-con-salida.ts`).
function Instruccion({ estado }: { estado: Estado }) {
  const [instruccion, setInstruccion] = useState('')
  const apagado = estado.redactando || estado.motivo !== null || instruccion.trim() === ''
  const reescribir = () => {
    if (apagado) return
    void estado.conInstruccion(instruccion).then((entro) => {
      if (entro) setInstruccion('')
    })
  }
  return (
    <div className="flex min-w-0 gap-2">
      <label htmlFor={ID_DE_LA_INSTRUCCION} className="sr-only">
        Instrucción
      </label>
      <Input
        id={ID_DE_LA_INSTRUCCION}
        value={instruccion}
        maxLength={LARGO_MAXIMO_INSTRUCCION_DEL_ASISTENTE}
        placeholder="Instrucción: qué tiene que cambiar"
        disabled={estado.redactando}
        className="min-h-11 min-w-0 flex-1 md:min-h-8"
        onChange={(evento) => {
          setInstruccion(evento.target.value)
        }}
        onKeyDown={(evento) => {
          if (evento.key === 'Enter') {
            evento.preventDefault()
            reescribir()
          }
        }}
      />
      <Button
        type="button"
        variant="outline"
        className={BOTON}
        disabled={apagado}
        aria-describedby={ID_DEL_MOTIVO}
        onClick={reescribir}
      >
        Reescribir
      </Button>
    </div>
  )
}

// El asistente de IA dentro de «Ver el texto», debajo del campo: los atajos de la empresa como botones (en una tira, con «Volver al texto base»
// primero), una instrucción libre con «Reescribir» y un renglón reservado para su error o su motivo. Sin configurar, lo dice y, a quien puede,
// ofrece «Configurar en Integraciones».
export function AsistenteDelTexto({ asistente, puedeConfigurar, estado, antes }: Props) {
  if (!asistente.configurado) {
    return (
      <Tira>
        {antes}
        <p className="shrink-0 text-(length:--text-sm) text-(--color-ink-faint)">
          {NO_CONFIGURADO}
          {puedeConfigurar ? <EnlaceAIntegraciones causa="configurar" /> : null}
        </p>
      </Tira>
    )
  }
  const apagado = estado.redactando || estado.motivo !== null
  return (
    <div className="grid min-w-0 gap-2">
      <Tira>
        {antes}
        {asistente.atajos.map((atajo) => (
          <Button
            key={atajo.id}
            type="button"
            variant="outline"
            className={BOTON}
            disabled={apagado}
            aria-describedby={ID_DEL_MOTIVO}
            onClick={() => {
              void estado.conAtajo(atajo.id)
            }}
          >
            <SparklesIcon aria-hidden />
            {atajo.nombre}
          </Button>
        ))}
      </Tira>
      <Instruccion estado={estado} />
      <Renglon error={estado.error} estado={estado} />
    </div>
  )
}
