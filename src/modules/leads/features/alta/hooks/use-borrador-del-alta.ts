'use client'

import { useMemo, type Dispatch, type SetStateAction } from 'react'
import { z } from 'zod'
import type { ValoresDeFormulario } from '@/shared/lib/campos'
import { useBorradorDeEstado } from '@/shared/ui/use-borrador-de-estado'
import type { TelefonoExtraDelAlta } from '../../../entities/telefonos-extra-del-alta'
import { conBorradorRepuesto, type Estado } from './estado-del-alta'

type Args = {
  estado: Estado
  setEstado: Dispatch<SetStateAction<Estado>>
  // Con lo que arranca el formulario: lo que no difiere de eso no se guarda.
  iniciales: ValoresDeFormulario
  activo: boolean
}

const SIN_EXTRAS: readonly TelefonoExtraDelAlta[] = []

// Lo que vuelve del almacenamiento pasa por la misma forma que manda el formulario; si no la tiene, no se repone.
const esquemaDeExtras = z.array(z.object({ id: z.guid(), telefono: z.string().max(60) })).max(20)

// Un solo borrador (y un solo «Recuperamos lo que habías escrito») para todo «Nuevo lead»: los datos del lead y, bajo la clave
// `extras`, los teléfonos extra. Una clave que el formulario ya no tiene (la del primer seguimiento de antes) no se repone.
export function useBorradorDelAlta({ estado, setEstado, iniciales, activo }: Args) {
  const escrito = useMemo(
    () => ({ ...estado.valores, extras: estado.extras }),
    [estado.valores, estado.extras],
  )
  const guardado = useMemo(() => ({ ...iniciales, extras: SIN_EXTRAS }), [iniciales])
  return useBorradorDeEstado({
    clave: 'lead-nuevo',
    valores: escrito,
    guardado,
    alReponer: (cambios) => {
      const { extras, ...datos } = cambios as Partial<typeof escrito>
      const leidos = extras === undefined ? null : esquemaDeExtras.safeParse(extras)
      setEstado((antes) => conBorradorRepuesto(antes, datos, leidos?.success ? leidos.data : null))
    },
    activo,
  })
}
