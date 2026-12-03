'use client'

import { useSearchParams } from 'next/navigation'
import type { ConteoAcotado } from '@/shared/lib/conteo'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { ubicacionDeLaPagina, type Pagina } from '@/shared/lib/paginacion'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { Button } from '@/shared/ui/button'
import { EstadoPaginaSinFilas, EstadoSinResultados, EstadoVacio } from '@/shared/ui/estados'
import { useFiltrosDelListado } from '@/shared/ui/filtros'
import { SimbolosDeIconos } from '@/shared/ui/icono-del-catalogo/simbolos-de-iconos'
import { CajaDeLaLista, UnaSolaVista } from '@/shared/ui/lista'
import { Paginacion, UbicacionDeLaPagina } from '@/shared/ui/paginacion'
import { useRegional } from '@/shared/ui/regional'
import type { ModoDelListado } from '../../../entities/alcance'
import { interpretarBusqueda } from '../../../entities/busqueda-de-leads'
import { iconosEnUso } from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import type { RecorridoAcotado } from '../../../entities/candidatos'
import { usePanelDeAlta } from '../../alta/hooks/use-panel-de-alta'
import { textoDeOcultos, useMostrarTachados } from './aviso-de-tachados-ocultos'
import { AvisoDelRecorrido, NadaPorAhora } from './aviso-del-recorrido'
import { useAlcanceDelListado } from '../hooks/use-alcance-del-listado'
import { TablaDeLeads } from './tabla-de-leads'
import { TarjetasDeLeads } from './tarjetas-de-leads'
import type { DatosDeLaLista, ParaMarcar } from './tipos'
import type { DatosDeUltimoContacto } from './ultimo-contacto'

type Props = DatosDeLaLista & {
  pagina: Pagina<FilaDeLead>
  modo: ModoDelListado
  puedeVerTodos: boolean
  puedeCrear: boolean
  marcar: ParaMarcar
  ultimoContacto: DatosDeUltimoContacto
  // Tabla o tarjetas en escritorio (`useVistaDeLeads`); por debajo de 768 px siempre van las tarjetas.
  vista: VistaDeLista
  // Quien mira: «Yo» en el chip del dueño de las tarjetas.
  usuarioId: string
  // Los que cumplen los filtros y quedaron afuera por tachados (hasta el tope del aviso).
  ocultos: ConteoAcotado
  // La búsqueda por un campo público se quedó en el tope del recorrido: hasta dónde llegó (4.03, 5a-9).
  recorrido: RecorridoAcotado | null
}

// No hay nada que mostrar, pero porque está tachado: decirlo y ofrecer verlos, no «Nada coincide».
function TodoTachado({ ocultos, ordena }: { ocultos: ConteoAcotado; ordena: boolean }) {
  const mostrar = useMostrarTachados()
  const { locale } = useRegional()
  return (
    <EstadoVacio
      titulo="Lo que coincide está tachado"
      descripcion={textoDeOcultos(ocultos, { ordena, locale })}
      accion={
        <Button type="button" onClick={mostrar}>
          Mostrarlos
        </Button>
      }
    />
  )
}

// Sin leads, y sin filtros ni cursor que lo expliquen: la frase y la salida que corresponde.
function VacioDeLeads({
  modo,
  puedeVerTodos,
  puedeCrear,
}: Pick<Props, 'modo' | 'puedeVerTodos' | 'puedeCrear'>) {
  const alta = usePanelDeAlta()
  const alcance = useAlcanceDelListado()
  const acciones = (
    <div className="flex flex-wrap justify-center gap-2">
      {puedeCrear ? (
        <Button type="button" onClick={alta.abrir}>
          Nuevo lead
        </Button>
      ) : null}
      {modo === 'mios' && puedeVerTodos ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            alcance.cambiar('todos')
          }}
        >
          Ver todos
        </Button>
      ) : null}
    </div>
  )
  return (
    <EstadoVacio
      titulo={modo === 'mios' ? 'Todavía no tienes leads en tu cartera' : 'Todavía no hay leads'}
      descripcion={
        puedeCrear
          ? 'Los que registres, y los que te compartan, van a aparecer acá.'
          : 'Los que te compartan van a aparecer acá.'
      }
      accion={puedeCrear || (modo === 'mios' && puedeVerTodos) ? acciones : undefined}
    />
  )
}

// La página sin filas: todo tachado, nada hasta el tope del recorrido, nada por filtro, una página que se quedó sin filas o sin leads todavía. Si los filtros
// ordenan no pueden haberla vaciado: sólo la búsqueda.
function SinFilas({
  ocultos,
  recorrido,
  ordena,
  hayCursor,
  modo,
  puedeVerTodos,
  puedeCrear,
}: Pick<Props, 'ocultos' | 'recorrido' | 'modo' | 'puedeVerTodos' | 'puedeCrear'> & {
  ordena: boolean
  hayCursor: boolean
}) {
  const filtros = useFiltrosDelListado()
  const buscaAlgo = interpretarBusqueda(filtros.valores.busqueda) !== null
  if (ocultos.n > 0 && !hayCursor) {
    return <TodoTachado ocultos={ocultos} ordena={ordena} />
  }
  // Se miró hasta el tope y no se encontró nada: no es «nada coincide», es «nada hasta ahora».
  if (recorrido) {
    return <NadaPorAhora recorrido={recorrido} ordena={ordena} />
  }
  if (ordena ? buscaAlgo : filtros.hayFiltros) {
    return <EstadoSinResultados alLimpiar={filtros.limpiar} />
  }
  if (hayCursor) {
    return <EstadoPaginaSinFilas />
  }
  return <VacioDeLeads modo={modo} puedeVerTodos={puedeVerTodos} puedeCrear={puedeCrear} />
}

// La lista de leads o el estado que corresponda: sin leads, sin resultados por filtro o una página
// que se quedó sin filas, centrado en la caja de la lista. Se dibuja una sola vista (`<UnaSolaVista>`): la tabla desde `md` (si la persona no eligió «Tarjetas»), las tarjetas por
// debajo; la paginación, al pie de la caja.
export function ResultadoDelListado(props: Props) {
  const {
    pagina,
    modo,
    puedeVerTodos,
    puedeCrear,
    marcar,
    ocultos,
    recorrido,
    ultimoContacto,
    vista,
    usuarioId,
    ...datos
  } = props
  const hayCursor = useSearchParams().has(CLAVE_DE_CURSOR)
  const ordena = (datos.orden ?? null) !== null

  if (pagina.filas.length === 0) {
    return (
      <CajaDeLaLista centrado>
        <SinFilas
          ocultos={ocultos}
          recorrido={recorrido}
          ordena={ordena}
          hayCursor={hayCursor}
          modo={modo}
          puedeVerTodos={puedeVerTodos}
          puedeCrear={puedeCrear}
        />
      </CajaDeLaLista>
    )
  }

  return (
    <CajaDeLaLista
      arriba={<UbicacionDeLaPagina ubicacion={ubicacionDeLaPagina(pagina, ordena)} />}
      pie={
        <>
          <Paginacion siguiente={pagina.siguiente} anterior={pagina.anterior} />
          {recorrido ? <AvisoDelRecorrido recorrido={recorrido} ordena={ordena} /> : null}
        </>
      }
    >
      <SimbolosDeIconos
        claves={iconosEnUso(pagina.filas, datos.origenes, datos.tipos, ultimoContacto.tipos)}
      />
      <UnaSolaVista
        preferida={vista}
        tabla={() => (
          <TablaDeLeads
            {...datos}
            leads={pagina.filas}
            marcar={marcar}
            ultimoContacto={ultimoContacto}
          />
        )}
        tarjetas={() => (
          <TarjetasDeLeads
            {...datos}
            leads={pagina.filas}
            marcar={marcar}
            ultimoContacto={ultimoContacto}
            usuarioId={usuarioId}
          />
        )}
      />
    </CajaDeLaLista>
  )
}
