'use client'

import { reglaEncendida, reglasParaMostrar } from '../../../entities/reglas/catalogo'
import type { DondeSeAbreElFlujo } from '../../../entities/reglas/impacto'
import type { EscrituraDeReglas } from '../hooks/use-escritura-de-reglas'
import { useReglasDelFlujo } from '../hooks/use-reglas-del-flujo'
import { FilaDeRegla } from './fila-de-regla'

type Props = {
  flujoId: string
  lugar: DondeSeAbreElFlujo
  reglas: readonly { regla: string; activa: boolean }[]
  sinPermiso: boolean
  escritura: EscrituraDeReglas
}

// Las reglas del flujo, una fila cada una, con su interruptor. El título «Reglas del flujo» es el del panel donde se abren.
export function ReglasDelFlujo({ flujoId, lugar, reglas, sinPermiso, escritura }: Props) {
  const { enUso, cambiar } = useReglasDelFlujo(flujoId, escritura)
  return (
    <section aria-label="Reglas del flujo" className="grid gap-3">
      <ul className="grid gap-2">
        {reglasParaMostrar(lugar.ambito, reglas).map((regla) => (
          <FilaDeRegla
            key={regla.clave}
            regla={regla}
            encendida={reglaEncendida(reglas, regla.clave)}
            deshabilitada={sinPermiso || escritura.enCurso}
            impacto={enUso[regla.clave]}
            lugar={lugar}
            alCambiar={(activa) => void cambiar(regla, activa)}
          />
        ))}
      </ul>
    </section>
  )
}
