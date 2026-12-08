'use client'

import type { ControlColocado } from '@/shared/lib/acomodo/modelo'
import { valorDeMuestra } from '@/shared/lib/acomodo/muestra'
import type { ValorDeFormulario } from '@/shared/lib/campos'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import type { CategoriaDeVehiculo } from '../../../entities/campo'
import { ayudaDelPegado } from '../../../entities/enlaces-por-alta'
import {
  comunDeLaColumna,
  TRAER_DE_LA_SUBASTA,
  type CampoDelAlta,
} from '../../../entities/modelo-del-alta'
import type { ClaveComun, TipoComun } from '../../../entities/comunes'
import { campoDeAtributo, camposDeComunes } from '../../alta/controles'

// Con qué se dibujan los controles fijos de la muestra: el tipo del origen, sus categorías, si la consulta de subastas está encendida y los enlaces
// por alta guardados (con 1, el campo de una línea).
export type MuestraDelAlta = {
  tipo: 'subasta' | 'manual'
  categorias: readonly CategoriaDeVehiculo[]
  apibara: boolean
  enlacesPorAlta: number
}

const NADA = () => undefined
// Los ids de la muestra son propios: los del alta los busca el foco del campo que abre activo.
const idDeMuestra = (clave: string) => `muestra-${clave}`

// Un dato común lleno, para ver cuánto ocupa (los de un campo del layout salen de `valorDeMuestra()`).
const DE_MUESTRA: Readonly<Partial<Record<ClaveComun, string>>> = {
  titulo: 'Toyota Corolla 2019',
  marca: 'Toyota',
  modelo: 'Corolla',
  anio: '2019',
  kilometraje: '45000',
  vin: '1HGCM82633A004352',
  lote: '41234567',
  plataforma: 'Copart',
  urlOrigen: 'https://ejemplo.com',
  precio: '12500',
}

function valorDelComun(
  clave: ClaveComun,
  tipo: TipoComun,
  muestra: MuestraDelAlta,
): ValorDeFormulario {
  if (tipo === 'si_no') return true
  if (tipo === 'categoria') return muestra.categorias.find((c) => c.activa)?.id ?? ''
  return DE_MUESTRA[clave] ?? ''
}

// «Traer de la subasta» como lo dibuja el alta: con la consulta encendida, el campo para pegar (de una línea con 1 enlace por alta; si no, el de
// varias con su ayuda) y su botón; apagada, el aviso.
function TraerDeMuestra({ apibara, enlacesPorAlta }: { apibara: boolean; enlacesPorAlta: number }) {
  if (!apibara) {
    return <Aviso>La consulta de subastas está apagada: carga el vehículo a mano.</Aviso>
  }
  return (
    <div className="grid gap-3">
      {enlacesPorAlta === 1 ? (
        <div className="grid gap-1.5">
          <Label htmlFor="muestra-pegado-de-subasta">Enlace de la subasta, VIN o lote</Label>
          <Input id="muestra-pegado-de-subasta" className="h-11 md:h-9" value="" readOnly />
        </div>
      ) : (
        <div className="grid gap-1.5">
          <Label htmlFor="muestra-pegado-de-subasta">Enlaces, VIN o lotes</Label>
          <Textarea id="muestra-pegado-de-subasta" rows={3} value="" readOnly />
          <p className="text-(length:--text-sm) text-(--color-ink-faint)">
            {ayudaDelPegado(enlacesPorAlta)}
          </p>
        </div>
      )}
      <div>
        <Button type="button" variant="outline" disabled>
          Traer datos
        </Button>
      </div>
    </div>
  )
}

type Props = { control: ControlColocado<CampoDelAlta>; muestra: MuestraDelAlta }

// Un control del alta de vehículo como lo dibuja el modal, con datos de prueba: lo pone el lienzo dentro de un `inert`, así que nada se enfoca ni
// cambia. Los ids llevan `muestra-` delante.
export function ControlDeMuestra({ control, muestra }: Props) {
  if (control.campo) {
    const campo = {
      ...campoDeAtributo(control.campo, undefined),
      clave: idDeMuestra(control.campo.clave),
    }
    return (
      <CampoDeFormulario
        campo={campo}
        valor={valorDeMuestra(control.campo)}
        error={undefined}
        alCambiar={NADA}
        deshabilitado={false}
      />
    )
  }
  if (control.clave === TRAER_DE_LA_SUBASTA) {
    return <TraerDeMuestra apibara={muestra.apibara} enlacesPorAlta={muestra.enlacesPorAlta} />
  }
  const comun = comunDeLaColumna(control.clave, muestra.tipo)
  const campo = comun ? camposDeComunes([comun], muestra.categorias, null)[0] : undefined
  if (!comun || !campo) {
    return null
  }
  return (
    <CampoDeFormulario
      campo={{ ...campo, clave: idDeMuestra(control.clave) }}
      valor={valorDelComun(comun.clave, comun.tipo, muestra)}
      error={undefined}
      alCambiar={NADA}
      deshabilitado={false}
    />
  )
}
