'use client'

import type { ClipboardEvent, KeyboardEvent } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { ayudaDelPegado, primerEnlace } from '../../../entities/enlaces-por-alta'

// El id lo busca el foco del campo activo (`traer_de_la_subasta`) y el panel de la hoja de cotizar: es el mismo en las dos formas.
export const ID_DEL_PEGADO = 'pegado-de-subasta'

type Props = {
  // Los enlaces por alta del origen: con 1, el campo es de una línea.
  tope: number
  texto: string
  alCambiar: (texto: string) => void
  ocupado: boolean
  consultando: boolean
  recortadas: number
  // Se pegaron varias líneas en el campo de una: se usó la primera.
  soloElPrimero: boolean
  alConsultar: () => void
  alPegarUno: (texto: string, habiaMas: boolean) => void
}

// Enter sin modificadores (y fuera de una composición del teclado): Ctrl/Cmd+Enter y Ctrl/Cmd+S siguen siendo del formulario.
function esEnterSolo(evento: KeyboardEvent<HTMLInputElement>): boolean {
  return (
    evento.key === 'Enter' &&
    !evento.ctrlKey &&
    !evento.metaKey &&
    !evento.altKey &&
    !evento.shiftKey &&
    !evento.nativeEvent.isComposing
  )
}

function BotonDeTraer({
  ocupado,
  consultando,
  vacio,
  alConsultar,
}: {
  ocupado: boolean
  consultando: boolean
  vacio: boolean
  alConsultar: () => void
}) {
  return (
    <div>
      <Button type="button" variant="outline" disabled={ocupado || vacio} onClick={alConsultar}>
        {consultando ? 'Consultando…' : 'Traer datos'}
      </Button>
    </div>
  )
}

// Con 1 enlace por alta, una línea: pegar trae (sólo la primera línea de lo pegado, y lo avisa si había más) y Enter trae sin enviar el
// formulario que lo rodea.
function PegadoDeUno({
  texto,
  alCambiar,
  ocupado,
  consultando,
  soloElPrimero,
  alConsultar,
  alPegarUno,
}: Props) {
  const vacio = texto.trim() === ''
  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={ID_DEL_PEGADO}>Enlace de la subasta, VIN o lote</Label>
        <Input
          id={ID_DEL_PEGADO}
          className="h-11 md:h-9"
          autoComplete="off"
          value={texto}
          disabled={ocupado}
          onChange={(evento) => {
            alCambiar(evento.target.value)
          }}
          // El navegador junta las líneas al pegar en un `<input>`: se lee lo pegado tal cual.
          onPaste={(evento: ClipboardEvent<HTMLInputElement>) => {
            const pegado = primerEnlace(evento.clipboardData.getData('text'))
            if (pegado.texto === '') {
              return
            }
            evento.preventDefault()
            alPegarUno(pegado.texto, pegado.habiaMas)
          }}
          onKeyDown={(evento) => {
            if (!esEnterSolo(evento)) {
              return
            }
            evento.preventDefault()
            if (!vacio && !ocupado) {
              alConsultar()
            }
          }}
        />
      </div>
      <BotonDeTraer
        ocupado={ocupado}
        consultando={consultando}
        vacio={vacio}
        alConsultar={alConsultar}
      />
      {soloElPrimero ? <Aviso tono="aviso">Se usó sólo el primer enlace.</Aviso> : null}
    </>
  )
}

// Con más de 1, uno por línea hasta el tope, y «Traer datos».
function PegadoDeVarios({
  tope,
  texto,
  alCambiar,
  ocupado,
  consultando,
  recortadas,
  alConsultar,
}: Props) {
  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={ID_DEL_PEGADO}>Enlaces, VIN o lotes</Label>
        <Textarea
          id={ID_DEL_PEGADO}
          value={texto}
          rows={3}
          disabled={ocupado}
          aria-describedby="ayuda-de-pegado"
          onChange={(evento) => {
            alCambiar(evento.target.value)
          }}
        />
        <p id="ayuda-de-pegado" className="text-(length:--text-sm) text-(--color-ink-faint)">
          {ayudaDelPegado(tope)}
        </p>
      </div>
      <BotonDeTraer
        ocupado={ocupado}
        consultando={consultando}
        vacio={texto.trim() === ''}
        alConsultar={alConsultar}
      />
      {recortadas > 0 ? (
        <Aviso tono="aviso">
          Se consultaron las primeras {tope}; quedaron fuera {recortadas}.
        </Aviso>
      ) : null}
    </>
  )
}

// Donde se pega lo que se quiere traer, con la forma que dicen los enlaces por alta del origen.
export function PegadoDeSubasta(props: Props) {
  return props.tope === 1 ? <PegadoDeUno {...props} /> : <PegadoDeVarios {...props} />
}
