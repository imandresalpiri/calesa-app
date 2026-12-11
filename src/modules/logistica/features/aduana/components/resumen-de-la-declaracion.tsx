'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { Badge } from '@/shared/ui/badge'
import { useRegional } from '@/shared/ui/regional'
import { textoDelCanal, type DeclaracionLeida } from '../../../entities/aduana/declaracion'
import { motivoParaNoCambiarVehiculos } from '../../../entities/aduana/para-elegir'
import { EL_TRAMITE_DE_ESTOS } from '../../../entities/aduana/textos'
import { useAgregarPorUrl } from '../hooks/use-agregar-por-url'
import { useRecienAgregados } from '../hooks/use-recien-agregados'
import { PasoAgregarVehiculosDiferido } from './diferidos'
import { EstadoDeTributos } from './estado-de-tributos'
import { MasDeLaDeclaracion } from './mas-de-la-declaracion'
import { useTituloDelPanel } from './titulo-del-panel'
import { VehiculosDeLaDeclaracion } from './vehiculos-de-la-declaracion'

type Props = {
  declaracion: DeclaracionLeida
  // Con `logistica.aduana.gestionar` (la base lo vuelve a exigir): enciende los botones de escribir.
  puedeGestionar: boolean
  // El origen de la pestaña, donde se buscan vehículos para agregar; nulo si la declaración se abrió fuera de una pestaña de Aduana (sólo lectura).
  origenId: string | null
}

function Estado({ declaracion }: { declaracion: DeclaracionLeida }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="secondary">{textoDelCanal(declaracion.canal)}</Badge>
      <EstadoDeTributos
        venceTributosEl={declaracion.venceTributosEl}
        pagada={declaracion.pagada}
        faltan={declaracion.faltan}
        vehiculos={declaracion.vehiculos.length}
        hayOcultos={declaracion.hayOcultos}
      />
    </div>
  )
}

// Los datos cargados de la declaración; los vacíos no ocupan lugar («⋯ › Editar» los completa).
function Datos({ declaracion }: { declaracion: DeclaracionLeida }) {
  const { zonaHoraria } = useRegional()
  const dia = (valor: string | null) =>
    valor === null ? null : formatearFecha(valor, { zona: zonaHoraria })
  const datos = [
    ['Aceptada el', dia(declaracion.aceptadaEl)],
    ['Vencen los tributos el', dia(declaracion.venceTributosEl)],
    ['Despachante', declaracion.despachante],
    ['Depósito', declaracion.deposito],
    ['Notas', declaracion.notas],
  ].filter((dato): dato is [string, string] => dato[1] !== null)
  return datos.length === 0 ? null : (
    <dl className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
      {datos.map(([etiqueta, valor]) => (
        <div
          key={etiqueta}
          className={etiqueta === 'Notas' ? 'grid min-w-0 sm:col-span-2' : 'grid min-w-0'}
        >
          <dt className="text-(length:--text-xs) text-(--color-ink-soft)">{etiqueta}</dt>
          <dd className="text-(length:--text-base) [overflow-wrap:anywhere] text-(--color-ink)">
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// El panel de una declaración, de arriba abajo: su estado y qué es (con el «⋯»), sus datos y sus vehículos. «Agregar vehículos» es un paso en el mismo panel
// (`?panel=agregar-vehiculos`), con el número en el título y el estado arriba. Ningún monto: la aduana sólo dice sí o no por unidad.
export function ResumenDeLaDeclaracion({ declaracion, puedeGestionar, origenId }: Props) {
  useTituloDelPanel(`Declaración N.º ${declaracion.numero}`)
  const motivo = motivoParaNoCambiarVehiculos({
    conCanal: declaracion.canal !== null,
    puedeGestionar,
    sinOrigen: origenId === null,
  })
  const paso = useAgregarPorUrl(motivo)
  const recien = useRecienAgregados()
  if (paso.abierto && origenId !== null) {
    return (
      <PasoAgregarVehiculosDiferido
        declaracion={declaracion}
        origenId={origenId}
        motivo={motivo}
        estado={<Estado declaracion={declaracion} />}
        alCerrar={paso.cerrar}
        alAgregar={recien.marcar}
      />
    )
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex min-w-0 items-start justify-between gap-3">
        <div className="grid min-w-0 gap-2">
          <Estado declaracion={declaracion} />
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">{EL_TRAMITE_DE_ESTOS}</p>
        </div>
        {puedeGestionar ? <MasDeLaDeclaracion declaracion={declaracion} /> : null}
      </header>
      <Datos declaracion={declaracion} />
      <VehiculosDeLaDeclaracion
        declaracion={declaracion}
        motivo={motivo}
        recienAgregados={recien.ids}
        alAgregar={paso.abrir}
      />
    </div>
  )
}
