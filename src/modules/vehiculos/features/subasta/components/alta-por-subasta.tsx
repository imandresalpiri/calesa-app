'use client'

import type { Route } from 'next'
import Link from 'next/link'
import type { CampoDeLayout, OrigenResumen } from '@/modules/origenes/client'
import { NOMBRE_DE_PLATAFORMA, plataformasConocidas } from '@/shared/lib/apibara'
import { Aviso } from '@/shared/ui/aviso'
import { Bloque } from '@/shared/ui/bloque'
import type { DisponibilidadDeApibara } from '../../../entities/apibara'
import type { Fuentes } from '../../../entities/esquema'
import { fotosDeSubasta, type ResultadoDeFotos } from '../../../entities/subasta-fotos'
import type { FormularioDeVehiculo } from '../../alta/hooks/use-formulario-de-vehiculo'
import { useAltaPorSubasta } from '../hooks/use-alta-por-subasta'
import type { GuardadoDeLinea } from '../hooks/use-guardado-de-subasta'
import { ListaDeLineas } from './lista-de-lineas'
import { PegadoDeSubasta } from './pegado-de-subasta'
import { RUTA_DE_INTEGRACIONES } from '../ruta'
import { NOTA_DE_SUBASTA, TITULO_DE_SUBASTA } from '../../../entities/modelo-del-alta'

type Props = {
  origen: OrigenResumen
  // Los campos activos del layout.
  campos: readonly CampoDeLayout[]
  fuentes: Fuentes
  estado: FormularioDeVehiculo
  apibara: DisponibilidadDeApibara
  traerFotos: (pedido: {
    vehiculoId: string
    raw: unknown
    nombre?: string
  }) => Promise<ResultadoDeFotos>
  // Lo último que se dio de alta desde el formulario, y de qué línea venía.
  guardado: GuardadoDeLinea | null
  // Los enlaces por alta del origen (docs/GLOSARIO.md): con 1, un campo de una línea y lo traído va directo al formulario.
  enlacesPorAlta: number
  // Lo que arranca pegado y si se consulta al montarse (el panel del vehículo de la hoja de cotizar; el inventario no pasa ninguno).
  textoInicial?: string
  consultarAlMontar?: boolean
  // Dentro de una tarjeta del alta («Traer de la subasta», con su título y su nota): sin su propio `<Bloque>`, que sería una tarjeta dentro de otra.
  sinMarco?: boolean
}

// Lo que se avisa tras cargar una ficha: de dónde salió y cuántas fotos se traen al guardar.
function DatosTraidos({ raw, sinLlenar }: { raw: Record<string, unknown>; sinLlenar: string[] }) {
  const plataforma = String(raw['platform'] ?? '')
  const conocida = plataformasConocidas([plataforma])[0]
  const nombre = conocida ? NOMBRE_DE_PLATAFORMA[conocida] : 'la subasta'
  const lote = raw['lot_number'] ? ` · lote ${String(raw['lot_number'])}` : ''
  const fotos = fotosDeSubasta(raw).length
  return (
    <Aviso tono="positivo">
      <p>
        Datos traídos de {nombre}
        {lote}. Revisa la ficha: es editable hasta que la guardes.
      </p>
      {fotos > 0 ? (
        <p>{fotos === 1 ? 'Se trae 1 foto' : `Se traen ${String(fotos)} fotos`} al guardar.</p>
      ) : null}
      {sinLlenar.length > 0 ? <p>No se pudo llenar: {sinLlenar.join(', ')}.</p> : null}
    </Aviso>
  )
}

function ApibaraApagada({ puedeConfigurar }: { puedeConfigurar: boolean }) {
  return (
    <Aviso>
      <p>
        La consulta de subastas está apagada: carga el vehículo a mano.
        {puedeConfigurar ? (
          <>
            {' '}
            <Link
              href={RUTA_DE_INTEGRACIONES as Route}
              className="text-(--color-primary) underline underline-offset-2"
            >
              Ir a Integraciones
            </Link>
          </>
        ) : null}
      </p>
    </Aviso>
  )
}

// El comienzo del alta en un origen de subasta: pegar un enlace de Copart o IAAI, un VIN o un lote
// (o varios, uno por línea, si los enlaces por alta del origen son más de 1) y que apibara llene la
// ficha. Nada se guarda hasta confirmarlo, y si apibara está apagada o falla, el formulario de abajo
// sigue siendo el de siempre.
export function AltaPorSubasta({
  origen,
  campos,
  fuentes,
  estado,
  apibara,
  traerFotos,
  guardado,
  enlacesPorAlta,
  textoInicial,
  consultarAlMontar,
  sinMarco = false,
}: Props) {
  const tope = enlacesPorAlta
  const alta = useAltaPorSubasta({
    origenId: origen.id,
    campos,
    fuentes,
    estado,
    traerFotos,
    guardado,
    tope,
    ...(textoInicial === undefined ? {} : { textoInicial }),
    ...(consultarAlMontar === undefined ? {} : { consultarAlMontar }),
  })
  const { consulta, lote } = alta

  if (!apibara.activa) {
    return <ApibaraApagada puedeConfigurar={apibara.puedeConfigurar} />
  }
  const cuerpo = (
    <div className="grid gap-3">
      <PegadoDeSubasta
        tope={tope}
        texto={alta.texto}
        alCambiar={alta.setTexto}
        ocupado={alta.ocupado}
        consultando={consulta.consultando}
        recortadas={consulta.recortadas}
        soloElPrimero={alta.soloElPrimero}
        alConsultar={() => void alta.consultar()}
        alPegarUno={alta.pegarUno}
      />
      <ListaDeLineas
        lineas={consulta.lineas}
        conRevisar={tope > 1}
        usada={estado.subasta?.clave ?? null}
        ocupado={alta.ocupado}
        puedeConfigurar={apibara.puedeConfigurar}
        guardando={lote.progreso}
        alUsar={alta.usar}
        alReintentar={(linea) => void alta.reintentar(linea)}
        alSeguirAMano={alta.seguirAMano}
        alGuardarListas={() => void lote.guardarListas(consulta.lineas)}
      />
      {estado.subasta && estado.subasta.clave === null ? (
        <DatosTraidos raw={estado.subasta.raw} sinLlenar={alta.sinLlenar} />
      ) : null}
    </div>
  )
  if (sinMarco) {
    return cuerpo
  }
  return (
    <Bloque titulo={TITULO_DE_SUBASTA} descripcion={NOTA_DE_SUBASTA}>
      {cuerpo}
    </Bloque>
  )
}
