'use client'

import { useMemo } from 'react'
import type { CampoDeFormulario } from '@/shared/lib/campos'
import type { ControlColocado } from '@/shared/lib/acomodo/modelo'
import type { Fuentes } from '../../../entities/esquema'
import { columnaDeComun, type CampoDelAlta } from '../../../entities/modelo-del-alta'
import { campoDeAtributo, camposDeComunes } from '../controles'

// El dato que dibuja cada control del acomodo: un común, por su columna (`categoria_id`); un campo del layout, por su clave. Lo usan el formulario
// del alta, el de la edición (con lo que el vehículo ya tiene: una categoría u opción apagada se sigue ofreciendo) y el esqueleto (que dibuja los
// mismos controles, invisibles, para medir lo mismo).
export function useControlesDelAlta(fuentes: Fuentes) {
  return useMemo(() => {
    const porClave = new Map<string, CampoDeFormulario>(
      camposDeComunes(
        fuentes.comunes,
        fuentes.categorias,
        fuentes.actuales?.categoriaId ?? null,
      ).map((campo) => [campo.clave, campo]),
    )
    const porColumna = new Map(
      fuentes.comunes.map((comun) => [columnaDeComun(comun.clave), porClave.get(comun.clave)]),
    )
    return (control: ControlColocado<CampoDelAlta>): CampoDeFormulario | null =>
      control.campo
        ? campoDeAtributo(control.campo, fuentes.actuales?.atributos[control.campo.clave])
        : (porColumna.get(control.clave) ?? null)
  }, [fuentes])
}
