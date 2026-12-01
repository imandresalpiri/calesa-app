'use client'

import { useMemo } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { Bloque } from '@/shared/ui/bloque'
import { Button } from '@/shared/ui/button'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { campoDelAlta, type ContextoDeAlta } from '../../../entities/alta'
import type { CampoDeLead } from '../../../entities/campo'
import { tarjetasDelAlta, type TarjetaDelAlta } from '../../../entities/tarjetas-del-alta'
import type { AltaDeLead } from '../hooks/use-alta-de-lead'
import { ClasificacionDelAlta } from './clasificacion-del-alta'
import { ContactoDelAlta } from './contacto-del-alta'

type Props = {
  id: string
  alta: AltaDeLead
  contexto: ContextoDeAlta
  campos: readonly CampoDeLead[]
  campoActivo: string
  puedeConfigurar: boolean
  // El alta se cierra porque se va a otra pantalla («Gestionar orígenes»).
  alSalir: () => void
  // Sólo abierto desde la hoja: elegir el lead que ya tiene el teléfono (`elegirElCreado`).
  alElegir?: ((leadId: string) => void) | undefined
}

// Lo que pasa con el guardado, dicho arriba del formulario: sin conexión, esperando para reintentar, o un rechazo que no es de ningún campo.
function Avisos({ alta }: { alta: AltaDeLead }) {
  return (
    <>
      {alta.enLinea ? null : (
        <Aviso tono="aviso">
          {alta.esperandoConexion
            ? 'No hay conexión. Lo que escribiste sigue acá y se va a guardar solo cuando vuelva.'
            : 'No hay conexión. Puedes seguir escribiendo: se guarda cuando vuelva.'}
        </Aviso>
      )}
      {alta.enLinea && alta.esperandoConexion ? (
        <Aviso tono="aviso">
          <p>No pudimos llegar al servidor. Lo que escribiste sigue acá.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 min-h-11 md:min-h-7"
            onClick={() => void alta.crear()}
            disabled={alta.enCurso}
          >
            Reintentar
          </Button>
        </Aviso>
      ) : null}
      {alta.aviso ? <Aviso tono="peligro">{alta.aviso}</Aviso> : null}
    </>
  )
}

// Los campos del layout de una tarjeta (Notas o un grupo), con sus controles de siempre.
function CamposDeLaTarjeta({ alta, campos }: { alta: AltaDeLead; campos: readonly CampoDeLead[] }) {
  return campos.map((campo) => {
    const control = campoDelAlta(campo)
    return (
      <CampoDeFormulario
        key={control.clave}
        campo={control}
        valor={alta.valores[control.clave]}
        error={alta.errores[control.clave]}
        alCambiar={(valor) => {
          alta.cambiar(control.clave, valor)
        }}
        deshabilitado={alta.enCurso}
      />
    )
  })
}

function Tarjeta({
  tarjeta,
  ...props
}: Omit<Props, 'id' | 'campos'> & { tarjeta: TarjetaDelAlta }) {
  const { alta, contexto } = props
  return (
    <Bloque titulo={tarjeta.titulo} {...(tarjeta.nota ? { descripcion: tarjeta.nota } : {})}>
      {tarjeta.tipo === 'contacto' ? (
        <ContactoDelAlta
          alta={alta}
          contexto={contexto}
          campoActivo={props.campoActivo}
          alElegir={props.alElegir}
        />
      ) : null}
      {tarjeta.tipo === 'clasificacion' ? (
        <ClasificacionDelAlta
          alta={alta}
          contexto={contexto}
          puedeConfigurar={props.puedeConfigurar}
          alSalir={props.alSalir}
        />
      ) : null}
      <CamposDeLaTarjeta alta={alta} campos={tarjeta.campos} />
    </Bloque>
  )
}

const COLUMNA = 'grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4'

// El formulario de «Nuevo lead»: las tarjetas (`tarjetasDelAlta`) en dos columnas desde 64 rem de ancho del formulario —a la izquierda
// Contacto y Notas; a la derecha los grupos y Clasificación— y debajo en una, en ese mismo orden (también al 200 %). El orden del DOM es el
// de las tarjetas: el foco al primer error lo sigue. Enter en un campo es «Crear lead».
export function FormularioDelAlta({ id, campos, ...props }: Props) {
  const tarjetas = useMemo(() => tarjetasDelAlta(campos), [campos])
  const { alta } = props
  const dibujar = (tarjeta: TarjetaDelAlta) => (
    <Tarjeta key={tarjeta.clave} tarjeta={tarjeta} {...props} />
  )
  return (
    <form
      id={id}
      noValidate
      className="@container/alta grid gap-4"
      onSubmit={(evento) => {
        evento.preventDefault()
        void alta.crear('modal')
      }}
    >
      <Avisos alta={alta} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-[64rem]/alta:grid-cols-2">
        <div className={COLUMNA}>
          {tarjetas.filter((t) => t.columna === 'izquierda').map(dibujar)}
        </div>
        <div className={COLUMNA}>
          {tarjetas.filter((t) => t.columna === 'derecha').map(dibujar)}
        </div>
      </div>
    </form>
  )
}
