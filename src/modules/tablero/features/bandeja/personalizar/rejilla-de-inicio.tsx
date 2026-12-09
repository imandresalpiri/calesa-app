'use client'

import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { EstadoVacio } from '@/shared/ui/estados'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import {
  disposicionDeInicio,
  firmaDeInicio,
  type PreferenciaDeInicio,
} from '../../../entities/disposicion-de-inicio'
import { EsqueletoDeBloque } from '../components/esqueleto-de-bloque'
import { MarcoDeBloque } from '../components/marco-de-bloque'
import { PanelDeInicioDiferido } from './diferidos'
import type { BloqueOfrecido } from './tipos'

const ID_DEL_BOTON = 'personalizar-inicio'

type Props = {
  // Lo que la persona puede ver por sus permisos, en el orden del catálogo.
  bloques: readonly BloqueOfrecido[]
  // Lo guardado (`inicio.bloques`).
  preferencia: PreferenciaDeInicio
  // El cuerpo de cada bloque que el servidor leyó (sólo los prendidos).
  cuerpos: Readonly<Record<string, ReactNode>>
}

// La rejilla de Inicio con «Personalizar». Orden, ancho y apagados se ven al instante, sin esperar al servidor; uno que se vuelve a prender
// muestra su esqueleto hasta que llega leído. «Doble» ocupa dos columnas sólo donde las hay: se mide el ancho de la rejilla y no el de la
// ventana, así en el celular y con el texto al 200 % queda de una.
export function RejillaDeInicio({ bloques, preferencia, cuerpos }: Props) {
  // Lo elegido que el servidor todavía no trae.
  const [elegida, fijarElegida] = useState<{ valor: PreferenciaDeInicio } | null>(null)
  const delServidor = firmaDeInicio(preferencia)
  const [vista, fijarVista] = useState(delServidor)
  if (vista !== delServidor) {
    fijarVista(delServidor)
    if (elegida && firmaDeInicio(elegida.valor) === delServidor) {
      fijarElegida(null)
    }
  }
  const actual = elegida ? elegida.valor : preferencia

  const panel = usePanelPorUrl('personalizar')
  const montar = useAbiertoAlgunaVez(panel.abierto)
  const titulos = new Map(bloques.map((bloque) => [bloque.clave, bloque.titulo]))
  const mostrados = disposicionDeInicio(bloques, actual).filter((fila) => fila.visible)

  const boton = (
    <Button
      id={ID_DEL_BOTON}
      variant="outline"
      size="sm"
      className="min-h-[44px] md:min-h-8"
      onClick={() => {
        panel.abrir()
      }}
    >
      <SlidersHorizontalIcon aria-hidden />
      Personalizar
    </Button>
  )

  return (
    <div className="@container grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {montar ? (
          <PanelDeInicioDiferido
            abierto={panel.abierto}
            alCerrar={panel.cerrar}
            focoAlCerrar={() => document.getElementById(ID_DEL_BOTON) ?? true}
            bloques={bloques}
            preferencia={actual}
            alElegir={(valor) => {
              fijarElegida({ valor })
            }}
          />
        ) : null}
        {mostrados.length > 0 ? boton : null}
      </div>
      {mostrados.length === 0 ? (
        <div className="rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)">
          <EstadoVacio titulo="Apagaste todos los bloques" accion={boton} />
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @xl:grid-cols-2 @5xl:grid-cols-3">
          {mostrados.map((fila) => (
            <MarcoDeBloque
              key={fila.clave}
              clave={fila.clave}
              titulo={titulos.get(fila.clave) ?? fila.clave}
              doble={fila.ancho === 'doble'}
            >
              {cuerpos[fila.clave] ?? <EsqueletoDeBloque />}
            </MarcoDeBloque>
          ))}
        </div>
      )}
    </div>
  )
}
