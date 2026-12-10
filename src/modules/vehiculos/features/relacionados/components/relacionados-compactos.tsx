'use client'

import { CarIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ConteoAcotado } from '@/shared/lib/conteo'
import { CabeceraDeBloque, VacioDeBloque } from '@/shared/ui/ficha-en-bloques'
import { TITULO_DE_BLOQUE } from '@/shared/ui/ficha-en-bloques/estilos'
import {
  accionesDelGrupo,
  type AccionDeRelacionados,
  type ContextoDeAcciones,
} from '../../../entities/acciones-de-relacionados'
import { accionesFueraDeLosGrupos } from '../../../entities/acciones-fuera-de-los-grupos'
import {
  TEXTO_DE_TODO_VACIO,
  gruposALaVista,
  type GrupoDeRelacionados,
  type GruposDeRelacionados,
} from '../../../entities/relacionados'
import { AccionSuelta } from './accion-suelta'
import { AccionesDeLaFila } from './acciones-de-la-fila'
import { GrupoCompacto } from './grupo-compacto'
import type { VerTodosDeUnGrupo } from './ver-todos-del-grupo'

type Props<Contraparte> = {
  grupos: GruposDeRelacionados<Contraparte>
  contexto: ContextoDeAcciones
  enCurso: boolean
  alElegir: (accion: AccionDeRelacionados) => void
  filasDe: (grupo: GrupoDeRelacionados<Contraparte>) => ReactNode
  verTodosDe: (grupo: GrupoDeRelacionados<Contraparte>) => VerTodosDeUnGrupo | null
  // La cabecera del bloque con su botón principal (la ficha del lead: «Vehículos» con «Vincular o marcar»). Sin esto, «Relacionados» sin botón (la
  // ficha del vehículo).
  encabezado?: EncabezadoDeRelacionados
  // La frase de todo vacío (sin esto, `TEXTO_DE_TODO_VACIO`).
  vacio?: string
  // Con la lupa del bloque (la ficha del lead): `grupos` es lo encontrado y esto, lo demás.
  busqueda?: BusquedaEnLosRelacionados<Contraparte> | undefined
}

// Sólo la ficha del lead: `lupa`, la del bloque (`<LupaDelBloque>`); `conteo`, la pastilla; `salidaDelVacio`, el botón junto a la frase.
export type EncabezadoDeRelacionados = {
  titulo: string
  conteo?: ConteoAcotado
  accion?: ReactNode
  lupa?: ReactNode
  salidaDelVacio?: ReactNode
}

export type BusquedaEnLosRelacionados<Contraparte> = {
  // Lo que va en lugar de los grupos (el esqueleto de la primera lectura, el fallo o «Nada con «…»»); null: los grupos de lo encontrado.
  enLugar: ReactNode
  // Llega otra lectura: lo anterior queda atenuado, del mismo alto.
  leyendo: boolean
  // Lo de siempre: lo que no tiene grupo a la vista sale de ahí, así el «⋯» del bloque no cambia al buscar.
  gruposDeSiempre: GruposDeRelacionados<Contraparte>
}

const ID_DEL_TITULO = 'relacionados-titulo'

// Con la lupa, el cuerpo va envuelto: `aria-busy` y atenuado mientras llega otra lectura (sin cambiar de alto), y lo que va en lugar de los
// grupos si algo.
function ConLaBusqueda({
  busqueda,
  children,
}: {
  busqueda: BusquedaEnLosRelacionados<unknown> | undefined
  children: ReactNode
}) {
  if (!busqueda) {
    return children
  }
  return (
    <div
      aria-busy={busqueda.leyendo}
      data-busqueda-del-bloque
      className={`grid min-w-0 grid-cols-[minmax(0,1fr)] ${busqueda.leyendo ? 'opacity-60' : ''}`}
    >
      {busqueda.enLugar ?? children}
    </div>
  )
}

// Todo vacío: en la ficha del lead, la línea del bloque con su botón; en la del vehículo, la frase con una acción.
function TodoVacio({
  frase,
  encabezado,
  accion,
}: {
  frase: string
  encabezado: EncabezadoDeRelacionados | undefined
  accion: ReactNode
}) {
  if (encabezado) {
    return (
      <VacioDeBloque Icono={CarIcon} texto={frase}>
        {encabezado.salidaDelVacio}
      </VacioDeBloque>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-(length:--text-sm) text-(--color-ink-soft)">
      <p>{frase}</p>
      {accion}
    </div>
  )
}

// «Relacionados» compacto (las fichas): el título («Relacionados», o la cabecera de `encabezado` con su botón) con el «⋯» de lo que no tiene grupo a la vista, y los grupos con algo en columnas que caben y que llenan el ancho (una
// en el celular o en una lateral angosta; en pantallas grandes, una grilla que se adapta a cuántos grupos hay, sin columnas vacías: `auto-fit`; en rem, así
// con el texto al 200 % caen columnas en vez de ensanchar). Si no hay nada, la frase con una acción a la vista.
export function RelacionadosCompactos<Contraparte>({
  grupos,
  contexto,
  enCurso,
  alElegir,
  filasDe,
  verTodosDe,
  encabezado,
  vacio = TEXTO_DE_TODO_VACIO,
  busqueda,
}: Props<Contraparte>) {
  const lista = gruposALaVista(grupos)
  const fuera = accionesFueraDeLosGrupos(busqueda?.gruposDeSiempre ?? grupos, contexto)
  const mas = (
    <AccionesDeLaFila
      nombre={`«${encabezado?.titulo ?? 'Relacionados'}»`}
      acciones={fuera.resto}
      enCurso={enCurso}
      alElegir={alElegir}
    />
  )
  const region = encabezado
    ? { 'aria-labelledby': ID_DEL_TITULO }
    : { 'aria-label': 'Relacionados' }
  return (
    <section {...region} className="grid min-w-0 gap-2">
      {encabezado ? (
        <CabeceraDeBloque
          id={ID_DEL_TITULO}
          titulo={encabezado.titulo}
          conteo={encabezado.conteo ?? null}
          lupa={encabezado.lupa}
          accion={encabezado.accion}
          resto={fuera.resto.length > 0 ? mas : null}
        />
      ) : (
        <div className="flex min-h-11 min-w-0 items-center gap-1 md:min-h-8">
          <h2 className={TITULO_DE_BLOQUE}>Relacionados</h2>
          {mas}
        </div>
      )}
      <ConLaBusqueda busqueda={busqueda}>
        {lista.length === 0 ? (
          <TodoVacio
            frase={vacio}
            encabezado={encabezado}
            accion={
              fuera.principal ? (
                <AccionSuelta accion={fuera.principal} enCurso={enCurso} alElegir={alElegir} />
              ) : null
            }
          />
        ) : (
          <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-x-4 gap-y-3">
            {lista.map((grupo) => (
              <GrupoCompacto
                key={grupo.tipo}
                lado={contexto.ancla.lado}
                grupo={grupo}
                acciones={accionesDelGrupo(
                  { tipo: grupo.tipo, filas: grupo.filas.length, ocultos: grupo.ocultos },
                  contexto,
                )}
                alElegir={alElegir}
                enCurso={enCurso}
                verTodos={verTodosDe(grupo)}
              >
                {filasDe(grupo)}
              </GrupoCompacto>
            ))}
          </div>
        )}
      </ConLaBusqueda>
    </section>
  )
}
