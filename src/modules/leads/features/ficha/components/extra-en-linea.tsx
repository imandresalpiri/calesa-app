'use client'

import { useEffect, type KeyboardEvent, type RefObject } from 'react'
import { AvisosDelFormulario } from '@/shared/ui/avisos-del-formulario'
import { Button } from '@/shared/ui/button'
import { Campo } from '@/shared/ui/campo'
import { CLAVE_DE_TELEFONO, LARGO_MAXIMO_DE_ETIQUETA } from '../../../entities/telefonos'
import { CampoTelefono } from '../../telefono/components/campo-telefono'
import { useFormularioDeExtra } from '../hooks/use-formulario-de-extra'
import type { AltaEnElLugar } from './telefonos-extra'

type Formulario = ReturnType<typeof useFormularioDeExtra>

const TELEFONO = 'lead-extra-nuevo-telefono'
const ETIQUETA = 'lead-extra-nuevo-etiqueta'

// Al irse (se agregó o se canceló), el foco vuelve a «Agregar teléfono» si quedó sin dueño.
function useFocoAlIrse(boton: RefObject<HTMLButtonElement | null>) {
  useEffect(
    () => () => {
      requestAnimationFrame(() => {
        const activo = document.activeElement
        if (activo === document.body || activo?.getAttribute('role') === 'dialog') {
          boton.current?.focus()
        }
      })
    },
    [boton],
  )
}

function Campos({ formulario }: { formulario: Formulario }) {
  return (
    <>
      <CampoTelefono
        id={TELEFONO}
        etiqueta="Teléfono extra"
        autoFocus
        valor={formulario.telefono}
        error={formulario.errores[CLAVE_DE_TELEFONO.telefono]}
        telefono={{
          verificando: formulario.verificando,
          verificacion: formulario.verificacion,
          aviso: formulario.avisoDelNumero,
          adoptar: false,
          comoSeGuarda: formulario.comoSeGuarda,
        }}
        textoDeAbrir="Ver ese lead"
        deshabilitado={formulario.enCurso}
        alCambiar={formulario.escribirTelefono}
      />
      <Campo
        nombre={ETIQUETA}
        etiqueta="Etiqueta (opcional)"
        autoComplete="off"
        maxLength={LARGO_MAXIMO_DE_ETIQUETA + 20}
        value={formulario.etiqueta}
        onChange={(evento) => {
          formulario.escribirEtiqueta(evento.target.value)
        }}
        error={formulario.errores[CLAVE_DE_TELEFONO.etiqueta]}
        disabled={formulario.enCurso}
      />
    </>
  )
}

// «Agregar teléfono» dentro de «Editar lead»: ahí no se abre un modal sobre otro, el número y su etiqueta se escriben en la misma tarjeta, con
// las mismas reglas que el modal de la ficha (`useFormularioDeExtra()`) y se guarda al momento. Enter agrega y Esc cancela, sin tocar el
// formulario del lead.
export function ExtraEnLinea(props: AltaEnElLugar) {
  const { lead, extras, guardar, alCerrar, boton, alEscribir } = props
  const formulario = useFormularioDeExtra({ lead, extras, guardar, alCerrar, abierto: true })
  const { enCurso, hayCambios } = formulario
  useFocoAlIrse(boton)
  useEffect(() => {
    alEscribir(hayCambios)
    return () => {
      alEscribir(false)
    }
  }, [alEscribir, hayCambios])

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      evento.stopPropagation()
      alCerrar()
    }
    if (evento.key === 'Enter' && evento.target instanceof HTMLInputElement) {
      evento.preventDefault()
      void formulario.enviar()
    }
  }

  return (
    <div role="group" aria-label="Agregar teléfono" className="grid gap-3" onKeyDown={alTeclear}>
      <AvisosDelFormulario
        enLinea={formulario.enLinea}
        esperandoConexion={formulario.esperandoConexion}
        enCurso={enCurso}
        conflicto={null}
        aviso={formulario.aviso}
        alReintentar={formulario.reintentar}
        alRecargar={() => undefined}
      />
      <Campos formulario={formulario} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="min-h-11 md:min-h-8"
          disabled={enCurso || formulario.sinPoderEnviar}
          onClick={() => void formulario.enviar()}
        >
          {enCurso ? 'Agregando…' : 'Agregar'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="min-h-11 md:min-h-8"
          disabled={enCurso}
          onClick={alCerrar}
        >
          Cancelar
        </Button>
      </div>
    </div>
  )
}
