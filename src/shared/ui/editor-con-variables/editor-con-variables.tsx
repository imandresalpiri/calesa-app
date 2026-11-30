'use client'

import { cn } from 'cn'
import { useId, type RefObject } from 'react'
import {
  avisoDeVariablesDesconocidas,
  PATRON_DE_VARIABLE,
  revisarVariables,
} from '@/shared/lib/texto-con-variables'
import { Label } from '../label'
import { BotonesDeVariable } from './botones-de-variable'
import { BuscadorDeDatos } from './buscador-de-datos'
import { CajaConEspejo } from './caja-con-espejo'
import type { VariableDelEditor } from './tipos'
import { useInsercionEnElCursor } from './use-insercion-en-el-cursor'
import { VistaPreviaDelTexto } from './vista-previa-del-texto'

type Props = {
  id: string
  etiqueta: string
  valor: string
  alCambiar: (texto: string) => void
  variables: readonly VariableDelEditor[]
  // Un valor de ejemplo por clave: con él, la vista previa muestra el texto como se verá. Sin él, no hay vista previa.
  valores?: Readonly<Record<string, string>>
  // Por qué no se puede guardar (lo dice el modal al enviar): va junto al campo, en lugar del aviso en vivo.
  motivo?: string | null
  largoMaximo: number
  deshabilitado?: boolean
  etiquetaDeLaVistaPrevia?: string
  // Una clave que no tiene botón pero el texto acepta (una familia abierta: `{ficha.<campo>}`, `{celda.<concepto>}`): no se avisa ni se
  // marca en rojo. Sin él, sólo valen las de `variables`.
  aceptaLaClave?: (clave: string) => boolean
  // Para una columna angosta con muchas variables (la pestaña «Textos» del editor de artes): la vista previa arriba, de alto fijo; los datos en un
  // buscador (`BuscadorDeDatos`) y, a la vista, sólo los `atajo` y las obligatorias, como botones chicos; la caja más baja.
  enPanel?: boolean
}

const ALTO_DE_LA_CAJA = { completa: 'h-52', enPanel: 'h-40' } as const
const ALTO_DE_LA_VISTA_PREVIA = 'h-32'

// Las claves que valen en el texto: las de los botones y, de las que el texto lleva, las que acepta quien lo usa.
function clavesQueValen(
  texto: string,
  claves: readonly string[],
  aceptaLaClave: ((clave: string) => boolean) | undefined,
): readonly string[] {
  if (!aceptaLaClave) {
    return claves
  }
  const aceptadas: string[] = []
  for (const [, clave = ''] of texto.matchAll(PATRON_DE_VARIABLE)) {
    if (!claves.includes(clave) && !aceptadas.includes(clave) && aceptaLaClave(clave)) {
      aceptadas.push(clave)
    }
  }
  return aceptadas.length === 0 ? claves : [...claves, ...aceptadas]
}

type PropsDeInsertar = {
  variables: readonly VariableDelEditor[]
  presentes: ReadonlySet<string>
  deshabilitado: boolean
  enPanel: boolean
  foco: RefObject<HTMLTextAreaElement | null>
  alInsertar: (clave: string) => void
}

// Cómo se ofrecen las variables: todas como botones o, en panel, el buscador y sólo los atajos y las obligatorias como botones chicos.
function InsertarVariables({
  variables,
  presentes,
  deshabilitado,
  enPanel,
  foco,
  alInsertar,
}: PropsDeInsertar) {
  if (!enPanel) {
    return (
      <BotonesDeVariable
        variables={variables}
        presentes={presentes}
        deshabilitado={deshabilitado}
        alInsertar={alInsertar}
      />
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <BuscadorDeDatos
        datos={variables}
        deshabilitado={deshabilitado}
        focoAlCerrar={foco}
        alElegir={alInsertar}
      />
      <BotonesDeVariable
        variables={variables.filter((v) => v.atajo === true || v.obligatoria === true)}
        presentes={presentes}
        deshabilitado={deshabilitado}
        compacto
        alInsertar={alInsertar}
      />
    </div>
  )
}

// Debajo de la caja: el aviso en vivo (o el motivo de quien lo usa) y el contador «N de 1000».
function AvisoYContador({
  idAviso,
  idContador,
  aviso,
  largo,
  largoMaximo,
}: {
  idAviso: string
  idContador: string
  aviso: string | null
  largo: number
  largoMaximo: number
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <p
        id={idAviso}
        role="status"
        aria-live="polite"
        className="min-w-0 flex-1 basis-40 text-(length:--text-sm) text-(--color-peligro-ink)"
      >
        {aviso}
      </p>
      <p
        id={idContador}
        className={cn(
          'text-(length:--text-xs) tabular-nums',
          largo > largoMaximo ? 'text-(--color-peligro-ink)' : 'text-(--color-ink-faint)',
        )}
      >
        {largo} de {largoMaximo}
      </p>
    </div>
  )
}

// Un texto largo con variables entre llaves: una `<textarea>` nativa (teclado, deshacer, lector de pantalla, IME y celular intactos) con el
// texto transparente sobre un espejo que dibuja lo mismo con las variables como pastillas. Los botones de variable insertan `{clave}` donde
// está el cursor, o sobre lo seleccionado, y devuelven el foco con el cursor detrás. Avisa en vivo cada `{…}` que el texto no acepta,
// cuenta los caracteres y, con `valores`, muestra la vista previa. No guarda nada: lo controla quien lo usa.
export function EditorConVariables({
  id,
  etiqueta,
  valor,
  alCambiar,
  variables,
  valores,
  motivo = null,
  largoMaximo,
  deshabilitado = false,
  etiquetaDeLaVistaPrevia = 'Vista previa',
  aceptaLaClave,
  enPanel = false,
}: Props) {
  const { areaRef, guardarSeleccion, insertar } = useInsercionEnElCursor(valor, alCambiar)
  const idAviso = useId()
  const idContador = useId()
  const claves = variables.map((variable) => variable.clave)
  const valen = clavesQueValen(valor, claves, aceptaLaClave)
  const obligatorias = variables.filter((v) => v.obligatoria === true).map((v) => v.clave)
  const { desconocidas, faltan } = revisarVariables(valor, valen, obligatorias)
  const presentes = new Set(claves.filter((clave) => !faltan.includes(clave)))
  const aviso = motivo ?? avisoDeVariablesDesconocidas(desconocidas, claves)
  const largo = [...valor].length
  const vistaPrevia = valores ? (
    <VistaPreviaDelTexto
      etiqueta={etiquetaDeLaVistaPrevia}
      texto={valor}
      claves={valen}
      valores={valores}
      alto={enPanel ? ALTO_DE_LA_VISTA_PREVIA : undefined}
    />
  ) : null

  return (
    <div className="grid gap-3">
      {enPanel ? vistaPrevia : null}
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{etiqueta}</Label>
        <InsertarVariables
          variables={variables}
          presentes={presentes}
          deshabilitado={deshabilitado}
          enPanel={enPanel}
          foco={areaRef}
          alInsertar={insertar}
        />
      </div>
      <div className="grid gap-1.5">
        <CajaConEspejo
          id={id}
          valor={valor}
          claves={valen}
          deshabilitado={deshabilitado}
          largoMaximo={largoMaximo}
          conAviso={aviso !== null}
          alto={enPanel ? ALTO_DE_LA_CAJA.enPanel : ALTO_DE_LA_CAJA.completa}
          describedBy={`${idContador}${aviso ? ` ${idAviso}` : ''}`}
          areaRef={areaRef}
          alEscribir={alCambiar}
          alMoverLaSeleccion={guardarSeleccion}
        />
        <AvisoYContador
          idAviso={idAviso}
          idContador={idContador}
          aviso={aviso}
          largo={largo}
          largoMaximo={largoMaximo}
        />
      </div>
      {enPanel ? null : vistaPrevia}
    </div>
  )
}
