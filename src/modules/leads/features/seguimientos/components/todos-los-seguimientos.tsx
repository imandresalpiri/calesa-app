'use client'

import { Button } from '@/shared/ui/button'
import { FalloDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/fallo-de-la-busqueda'
import { SinCoincidencias } from '@/shared/ui/ficha-en-bloques/sin-coincidencias'
import { useRegional } from '@/shared/ui/regional'
import type { Seguimiento } from '../../../entities/seguimiento'
import { useLecturaDeTodos, type DatosDeTodos } from '../hooks/use-lectura-de-todos'
import { useSeguimientos } from '../hooks/use-seguimientos'
import { EsqueletoDeSeguimientos } from './esqueleto-de-seguimientos'
import { LineaDeSeguimientos } from './linea-de-seguimientos'

type Props = {
  leadId: string
  // El término del campo (`?q=`); nulo: todos.
  texto: string | null
  // Algo se anotó, editó o eliminó: al cerrarse el drawer, la ficha se vuelve a leer.
  alCambiar: () => void
  // «Limpiar búsqueda» del vacío por búsqueda: quita el término y deja el foco en el campo.
  alLimpiar: () => void
}

function Contenido({
  leadId,
  texto,
  datos,
  alCambiar,
  alLimpiar,
}: Props & { datos: DatosDeTodos }) {
  const { zonaHoraria } = useRegional()
  const leidos = useSeguimientos(leadId, datos.pagina, texto)
  const seguimientos = {
    ...leidos,
    poner: (uno: Seguimiento) => {
      leidos.poner(uno)
      alCambiar()
    },
  }
  const sinCoincidencias = texto !== null && leidos.lista.length === 0 && leidos.desde === null
  return (
    <LineaDeSeguimientos
      leadId={leadId}
      tipos={datos.tipos}
      zona={zonaHoraria}
      seguimientos={seguimientos}
      enDrawer
      enLugar={
        sinCoincidencias ? <SinCoincidencias termino={texto} alLimpiar={alLimpiar} /> : undefined
      }
    />
  )
}

// «Ver todos los seguimientos» (`?todos=seguimientos`): la línea de tiempo completa (anotar, editar y eliminar lo propio, «Ver más» hasta
// el tope, «Ir a una fecha»), leída desde el navegador al abrirse y, con el término del campo (`?q=`), sólo lo que coincide (`ver más`, «Ir
// a una fecha» y «Recargar» también). Mientras llega otro término, lo anterior queda atenuado; lo que llega se monta de nuevo (`key`): la
// ventana y «Ver más» empiezan otra vez. Los modales se dibujan dentro del drawer: Base UI los anida (Esc cierra sólo el de arriba).
export function TodosLosSeguimientos({ leadId, texto, alCambiar, alLimpiar }: Props) {
  const { lectura, leyendo, reintentar } = useLecturaDeTodos(leadId, texto)
  if (lectura === null) {
    return <EsqueletoDeSeguimientos forma="linea" />
  }
  if (lectura.estado === 'error') {
    return lectura.texto !== null ? (
      <FalloDeLaBusqueda alReintentar={reintentar} />
    ) : (
      <div role="alert" className="grid gap-3">
        <p className="text-(length:--text-sm) text-(--color-ink)">
          No se pudieron cargar los seguimientos.
        </p>
        <Button type="button" variant="outline" onClick={reintentar} className="w-fit">
          Reintentar
        </Button>
      </div>
    )
  }
  return (
    <div
      aria-busy={leyendo}
      data-busqueda-de-todos={lectura.texto ?? undefined}
      className={`grid min-w-0 ${leyendo ? 'opacity-60' : ''}`}
    >
      <Contenido
        key={`${leadId}|${lectura.texto ?? ''}`}
        leadId={leadId}
        texto={lectura.texto}
        datos={lectura.datos}
        alCambiar={alCambiar}
        alLimpiar={alLimpiar}
      />
    </div>
  )
}
