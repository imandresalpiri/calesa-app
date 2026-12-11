import { Skeleton } from '../skeleton'
import {
  ALTO_DE_LA_FICHA,
  ALTO_DEL_INDICE,
  ALTO_MINIMO_DE_BLOQUE,
  BOTONES_DE_LA_FRANJA,
  COLUMNAS_SEGUN_EL_LADO,
  FRANJA_DE_FICHA,
  GRILLA_DE_LA_FRANJA,
  LINEA_DE_ARRIBA_DE_LA_FRANJA,
  LINEAS_DE_LA_FRANJA,
  NOMBRE_EN_LA_FRANJA,
  TARJETA_DE_FICHA,
  type LadoDelLateral,
} from './estilos'

// La franja de la ficha del lead mientras llega: la misma tarjeta con las mismas dos líneas y sus tres botones.
function EsqueletoDeLaFranja() {
  return (
    <div className={FRANJA_DE_FICHA}>
      <div className={GRILLA_DE_LA_FRANJA}>
        <div className={LINEAS_DE_LA_FRANJA}>
          <div className={LINEA_DE_ARRIBA_DE_LA_FRANJA}>
            <Skeleton className="h-5 w-44 max-w-full" />
          </div>
          <div className={`flex items-center ${NOMBRE_EN_LA_FRANJA}`}>
            <Skeleton className="h-7 w-56 max-w-full" />
          </div>
        </div>
        <div className={BOTONES_DE_LA_FRANJA}>
          {Array.from({ length: 3 }, (_, n) => (
            <div key={n} className="flex size-[44px] items-center justify-center md:size-8">
              <Skeleton className="size-6" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Mientras llega una ficha en bloques: la misma forma y el mismo alto (dos columnas desde 56 rem de contenedor, una por debajo), la tarjeta del
// lateral, el índice y dos bloques; con el lateral del mismo lado y los mismos anchos que la ficha (sin saltos al cargar).
export function EsqueletoDeFichaEnDosColumnas({
  ladoDelLateral = 'izquierda',
  conCabecera = false,
}: {
  ladoDelLateral?: LadoDelLateral
  // Con la franja de arriba (la ficha del lead): a todo el ancho, sus dos líneas y sus botones; el lateral ya no las repite, y la franja y
  // los bloques son tarjetas.
  conCabecera?: boolean
}) {
  const lado = COLUMNAS_SEGUN_EL_LADO[ladoDelLateral]
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando la ficha"
      className={`@container/ficha ${ALTO_DEL_INDICE}`}
    >
      <div
        className={`grid gap-4 ${ALTO_DE_LA_FICHA} @[56rem]/ficha:grid-rows-[auto_minmax(0,1fr)]`}
      >
        <div className="grid gap-4">
          <Skeleton className="h-5 w-16" />
          {conCabecera ? <EsqueletoDeLaFranja /> : null}
        </div>
        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-4 @[56rem]/ficha:min-h-0 @[56rem]/ficha:grid-rows-[minmax(0,1fr)] @[56rem]/ficha:gap-6 ${lado.grilla}`}
        >
          <div
            className={`grid content-start gap-4 self-start rounded-(--radius-card) border border-(--color-line) p-4 ${lado.lateral}`}
          >
            {conCabecera ? null : (
              <>
                <Skeleton className="h-7 w-56 max-w-full" />
                <Skeleton className="h-4 w-32" />
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }, (_, n) => (
                <Skeleton key={n} className="h-9" />
              ))}
            </div>
            <Skeleton className="h-16" />
          </div>
          <div
            className={`grid min-w-0 content-start gap-8 @[56rem]/ficha:min-h-0 @[56rem]/ficha:gap-8 @[56rem]/ficha:overflow-hidden ${lado.principal}`}
          >
            <div className="flex h-(--alto-del-indice) items-center gap-2 border-b border-(--color-line)">
              {Array.from({ length: 4 }, (_, n) => (
                <Skeleton key={n} className="h-5 w-24" />
              ))}
            </div>
            {Array.from({ length: 2 }, (_, n) => (
              <div
                key={n}
                className={`grid gap-3 ${conCabecera ? `content-start ${TARJETA_DE_FICHA} ${ALTO_MINIMO_DE_BLOQUE}` : ''}`}
              >
                <Skeleton className="h-5 w-40" />
                <Skeleton className={conCabecera ? 'h-24' : 'h-40 rounded-(--radius-card)'} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
