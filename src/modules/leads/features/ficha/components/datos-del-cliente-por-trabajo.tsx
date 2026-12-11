'use client'

import { formatearFechaHora } from '@/shared/lib/fechas'
import { Dato, DatosPorGrupo } from '@/shared/ui/campos'
import { useRegional } from '@/shared/ui/regional'
import type { CampoDeLead } from '../../../entities/campo'
import { datoDelCampo } from '../../../entities/datos-clave-del-lead'
import type { ClientePorTrabajo } from '../../../entities/ficha-por-trabajo'
import { SoloLaCartera } from './solo-la-cartera'
import { TelefonosDeLaFicha } from './telefonos-de-la-ficha'

type Props = {
  cliente: ClientePorTrabajo
  // Los campos activos del layout.
  campos: readonly CampoDeLead[]
}

// En rem y con `minmax(0, …)`: con el texto al 200 % caen columnas en vez de ensanchar.
const REJILLA = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-x-4 gap-y-3'

// El cuerpo de la ficha del cliente por trabajo (`<FichaDelClientePorTrabajo>`, cuya franja dice el tipo y el origen): quién lo tiene, sus teléfonos y sus datos por grupo, todo a la vista y sin ninguna
// acción. Los teléfonos llegan completos y por eso se pueden llamar; los datos «solo la cartera» no llegan y se dicen (`enCartera` falso en
// `datoDelCampo()`).
export function DatosDelClientePorTrabajo({ cliente, campos }: Props) {
  const { zonaHoraria } = useRegional()
  return (
    <>
      <dl className={REJILLA}>
        <Dato etiqueta="Lo tiene">{cliente.tieneNombre ?? 'Otra persona'}</Dato>
        <Dato etiqueta="Creado">{formatearFechaHora(cliente.creadoEn, { zona: zonaHoraria })}</Dato>
      </dl>
      <TelefonosDeLaFicha
        ficha={{
          telefono: cliente.telefono,
          telefonoCc: cliente.telefonoCc,
          telefonos: cliente.telefonos,
          // No es de su cartera, pero la base entregó los números completos: se llaman.
          enCartera: true,
        }}
      />
      <DatosPorGrupo
        campos={campos}
        atributos={cliente.atributos}
        valorDe={(campo) =>
          datoDelCampo(campo, cliente.atributos, false).tipo === 'privado' ? (
            <SoloLaCartera />
          ) : null
        }
      />
    </>
  )
}
