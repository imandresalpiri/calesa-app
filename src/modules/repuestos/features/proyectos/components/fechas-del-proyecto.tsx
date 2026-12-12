import {
  textoDeLaLlegada,
  vencimientoApDicho,
  type LlegadaParaLaCabecera,
  type TonoDelVencimientoAp,
} from '../../../entities/proyectos/fechas-de-la-cabecera'

// Las dos líneas de fechas de la cabecera de `/repuestos/[id]` (`docs/UX.md` › «Cabecera»): cuándo llega o llegó el vehículo y cuándo vence el AP. Una línea cada una
// (elipsis y la fecha entera en el `title`); el tono se dice con palabras (nunca sólo color) y con `data-tono`. De servidor: no suman JS.

const TONO: Record<TonoDelVencimientoAp, string> = {
  sin_fecha: 'text-(--color-ink-soft)',
  vigente: 'text-(--color-ink-soft)',
  por_vencer: 'font-medium text-(--color-aviso-ink)',
  vencido: 'font-medium text-(--color-peligro-ink)',
}

export function LineaDeLlegada({ llegada }: { llegada: LlegadaParaLaCabecera | null }) {
  const { texto, completo } = textoDeLaLlegada(llegada)
  return (
    <span
      data-llegada-del-vehiculo
      className="truncate text-(--color-ink-soft)"
      title={completo ?? texto}
    >
      {texto}
    </span>
  )
}

// `hoy`: el día de la empresa (`AAAA-MM-DD`), que pone quien dibuja: la cuenta de días no depende del reloj del navegador.
export function LineaDelAp({ apVenceEl, hoy }: { apVenceEl: string | null; hoy: string }) {
  const { tono, texto, completo } = vencimientoApDicho(apVenceEl, hoy)
  return (
    <span
      data-ap-del-proyecto
      data-tono={tono}
      className={`truncate ${TONO[tono]}`}
      title={completo ?? texto}
    >
      {texto}
    </span>
  )
}
