'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { RUTAS } from '@/shared/lib/rutas'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import { EstadoError } from '@/shared/ui/estados'
import {
  TOPE_DE_TABLAS_DE_AYUDA,
  type LecturaDeLaAyuda,
} from '../../../../entities/cotizador/ayuda'
import type { UsoDeLaCifra } from './cifra-de-la-ayuda'
import { TablaDeLaEmpresa } from './tabla-de-la-empresa'

type Props = {
  ayuda: LecturaDeLaAyuda
  puedeConfigurar: boolean
  uso: UsoDeLaCifra | null
}

// Las tablas de ayuda de la empresa en la moneda de la cotización, una sección por tabla (al mismo nivel que «Logística por tramo» y «Cajas»). Sin
// tablas, con `repuestos.configurar`, el enlace a Configuración; sin la clave, nada. Si la lectura falló, lo dice con «Reintentar».
export function TablasDeLaEmpresa({ ayuda, puedeConfigurar, uso }: Props) {
  const router = useRouter()
  if (!ayuda.ok) {
    return (
      <EstadoError
        compacto
        titulo="No pudimos cargar las tablas de ayuda."
        alReintentar={() => {
          router.refresh()
        }}
      />
    )
  }
  if (ayuda.tablas.length === 0) {
    return puedeConfigurar ? (
      <Link
        href={`${RUTAS.cotizadorDeRepuestos}#ayuda-al-cotizar` as Route}
        className="inline-flex min-h-11 items-center justify-self-start text-(length:--text-sm) font-medium text-(--color-primario-ink) underline underline-offset-4"
      >
        Agregar tablas de ayuda
      </Link>
    ) : null
  }
  return (
    <>
      {ayuda.tablas.map((tabla) => (
        <TablaDeLaEmpresa key={tabla.id} tabla={tabla} uso={uso} />
      ))}
      {ayuda.hayMas ? (
        <AvisoDeTope
          texto={`Se muestran las primeras ${String(TOPE_DE_TABLAS_DE_AYUDA)} tablas.`}
        />
      ) : null}
    </>
  )
}
