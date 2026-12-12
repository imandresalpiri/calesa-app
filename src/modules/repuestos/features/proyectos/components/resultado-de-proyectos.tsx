'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { CLAVE_DE_CURSOR, cumpleElMinimo } from '@/shared/lib/filtros'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoPaginaSinFilas, EstadoSinResultados, EstadoVacio } from '@/shared/ui/estados'
import { AvisoNingunoCumple, useFiltrosDelListado } from '@/shared/ui/filtros'
import { ListaConPie, UnaSolaVista } from '@/shared/ui/lista'
import { useAhora } from '@/shared/ui/use-ahora'
import { Paginacion, UbicacionDeLaPagina } from '@/shared/ui/paginacion'
import {
  MINIMO_DE_BUSQUEDA_DE_PROYECTOS,
  type EstadoDelListado,
} from '../../../entities/proyectos/listado'
import type { PaginaDelListado } from '../../../entities/proyectos/pagina-ordenada'
import { rutaDelProyecto } from '../../../entities/proyectos/rutas'
import { TablaDeProyectos } from './tabla-de-proyectos'
import { TarjetasDeProyectos } from './tarjetas-de-proyectos'

type Props = {
  pagina: PaginaDelListado
  estado: EstadoDelListado
  // «Nuevo proyecto», si la persona puede crear: lo llena el vacío de primera vez.
  nuevo: ReactNode
  // Tabla o tarjetas, la que eligió la persona (sin elegir, las tarjetas): por debajo de `md` siempre son tarjetas.
  vista: VistaDeLista
  // El instante en que el servidor leyó la página (ISO): lo relativo («AP vence en 12 días») se cuenta contra él.
  ahora: string
  // El teléfono de cada cliente, ya escrito, por id de proyecto.
  telefonos: Readonly<Record<string, string>>
}

// Dónde estás, si los filtros filtran: sin total ni «Página N». Con cursor se ofrece volver al principio (la base sólo camina hacia adelante, sin «Anterior»).
function VolverAlPrincipio() {
  const ruta = usePathname()
  const parametros = new URLSearchParams(useSearchParams())
  parametros.delete(CLAVE_DE_CURSOR)
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-(length:--text-sm) text-(--color-ink-soft)">
      <span>Estás viendo proyectos más antiguos.</span>
      <Link
        href={`${ruta}?${parametros.toString()}` as Route}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        Volver al principio
      </Link>
    </p>
  )
}

// Si los filtros ordenan, lo dice (cada tramo tiene su antigüedad); si filtran, sólo hay algo que decir más allá del principio.
function DondeEstas({ ordena, hayCursor }: { ordena: boolean; hayCursor: boolean }) {
  if (ordena) {
    return <UbicacionDeLaPagina ubicacion={{ tipo: 'por_filtros', alPrincipio: !hayCursor }} />
  }
  return hayCursor ? <VolverAlPrincipio /> : null
}

// La lista o el estado que corresponda: vacío de primera vez, vacío por filtro (con «Limpiar»), una página que se quedó sin filas o los proyectos, en una sola vista (la tabla desde
// `md` y tarjetas por debajo). Ningún total: la base no cuenta.
export function ResultadoDeProyectos({ pagina, estado, nuevo, vista, ahora, telefonos }: Props) {
  const router = useRouter()
  const instante = useAhora(ahora)
  const hayCursor = useSearchParams().has(CLAVE_DE_CURSOR)
  const { filas, orden } = pagina

  if (filas.length === 0) {
    return (
      <ListaConPie>
        <SinProyectos estado={estado} ordena={orden !== null} nuevo={nuevo} hayCursor={hayCursor} />
      </ListaConPie>
    )
  }

  const abrir = (id: string) => {
    router.push(rutaDelProyecto(id) as Route)
  }
  const lista = { proyectos: filas, orden, alAbrir: abrir, ahora: instante, telefonos }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {/* Al principio y sin ninguno arriba: no es un vacío, debajo está el resto. */}
      {orden?.cumplen === 0 && !hayCursor ? <AvisoNingunoCumple /> : null}
      <ListaConPie
        arriba={<DondeEstas ordena={orden !== null} hayCursor={hayCursor} />}
        pie={<Paginacion siguiente={pagina.siguiente} anterior={null} />}
      >
        <UnaSolaVista
          preferida={vista}
          tabla={() => <TablaDeProyectos {...lista} />}
          tarjetas={() => <TarjetasDeProyectos {...lista} />}
        />
      </ListaConPie>
    </div>
  )
}

// Sin proyectos: una página que se quedó sin filas, vacío por filtro (con «Limpiar») o el vacío de primera vez. Si el estado ordena no quita a nadie: sólo la búsqueda puede
// haber vaciado la lista.
function SinProyectos({
  estado,
  ordena,
  nuevo,
  hayCursor,
}: Pick<Props, 'estado' | 'nuevo'> & { ordena: boolean; hayCursor: boolean }) {
  const filtros = useFiltrosDelListado()
  const busca = cumpleElMinimo(filtros.valores.busqueda.trim(), MINIMO_DE_BUSQUEDA_DE_PROYECTOS)
  if (hayCursor) {
    return <EstadoPaginaSinFilas />
  }
  if (ordena ? busca : filtros.hayFiltros) {
    return <EstadoSinResultados alLimpiar={filtros.limpiar} etiquetaDeLimpiar="Quitar filtros" />
  }
  return (
    <EstadoVacio
      titulo="Todavía no hay proyectos de repuestos."
      descripcion={
        estado === 'abiertos' && !ordena
          ? 'Los proyectos cerrados no se muestran: elige «Todos» en Estado para verlos.'
          : undefined
      }
      accion={nuevo}
    />
  )
}
