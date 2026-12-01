'use client'

import { useAction } from 'next-safe-action/hooks'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { guardarPreferencia } from '@/modules/equipo/client'
import { CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA } from '@/shared/lib/campo-activo-del-alta'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { Button } from '@/shared/ui/button'
import { avisarError } from '@/shared/ui/toasts'
import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerDatosDelAlta, olvidarDatosDelAlta } from '../../../composicion.client'
import { opcionesDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import {
  LO_DE_LA_EMPRESA,
  opcionesConocidas,
  textoDeLoDeLaEmpresa,
  type CampoActivoDelPerfil,
} from '../../../entities/campo-activo-del-perfil'
import { SelectDelCampoActivo } from './select-del-campo-activo'

type Props = { perfil: CampoActivoDelPerfil }

// «Abrir «Nuevo lead» en» del modal Preferencias de `/perfil` (docs/GLOSARIO.md › «Campo que abre activo»): los campos del alta se leen al
// abrirse (los mismos que lee el alta, un minuto en memoria). Se guarda al elegir, como la zona horaria; si falla vuelve a lo de antes. Al
// guardar, el alta olvida lo leído para abrir ya en el nuevo, y la página se vuelve a dibujar (la fila de la tarjeta).
export function SelectorDelCampoActivo({ perfil }: Props) {
  const { lectura, reintentar } = useLecturaAlMontar(leerDatosDelAlta, 'campo-activo-del-perfil')
  const [valor, setValor] = useState(perfil.elegido?.valor ?? LO_DE_LA_EMPRESA)
  const { executeAsync, isPending } = useAction(guardarPreferencia)
  const router = useRouter()

  async function cambiar(nuevo: string) {
    const anterior = valor
    setValor(nuevo)
    const envio = await enviarAccion(
      executeAsync({
        clave: CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA,
        valor: nuevo === LO_DE_LA_EMPRESA ? null : nuevo,
      }),
      'No se pudo guardar tu preferencia.',
    )
    if (envio.ok) {
      olvidarDatosDelAlta()
      router.refresh()
    } else {
      setValor(anterior)
      avisarError(envio.error)
    }
  }

  const opciones =
    lectura.estado === 'leido'
      ? [
          { valor: LO_DE_LA_EMPRESA, etiqueta: textoDeLoDeLaEmpresa(perfil) },
          ...opcionesDelCampoActivo(lectura.dato.campos),
        ]
      : opcionesConocidas(perfil)
  return (
    <div className="grid gap-1.5">
      <SelectDelCampoActivo
        error={lectura.estado === 'fallo' ? 'No pudimos leer los campos del alta.' : undefined}
        opciones={opciones}
        value={valor}
        disabled={isPending || lectura.estado !== 'leido'}
        onChange={(evento) => void cambiar(evento.target.value)}
      />
      {lectura.estado === 'fallo' ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px] justify-self-start md:min-h-8"
          onClick={reintentar}
        >
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}
