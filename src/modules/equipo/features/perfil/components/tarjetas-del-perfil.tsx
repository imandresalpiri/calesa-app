'use client'

import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'
import {
  accionRapidaEfectiva,
  PANEL_ACCION_RAPIDA,
  type ClaveDeNuevo,
} from '@/shared/lib/claves-de-nuevo'
import { Avatar } from '@/shared/ui/avatar'
import { useDensidad } from '@/shared/ui/densidad'
import { usePorPagina } from '@/shared/ui/por-pagina'
import { useRegional } from '@/shared/ui/regional'
import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { TEMAS } from '../../../entities/preferencias'
import {
  textoDeItemsPorPagina,
  textoDeLaDensidad,
  textoDeLaVistaDeCompartir,
  textoDeLaZona,
  textoDelTema,
  textoDeVistos,
} from '../../../entities/resumen-de-preferencias'
import { usePreferenciaDeVistos } from '../../vistos/components/proveedor-de-vistos'
import { useAccionRapida } from '../hooks/use-accion-rapida'
import { usePanelesDelPerfil } from '../hooks/use-paneles-del-perfil'
import { ModalDePreferenciasDiferido, ModalDeTuDiferido } from './diferidos'
import type { CampoActivoEnElPerfil } from './modal-de-preferencias'
import type { PropsDeModalDeTu } from './modal-de-tu'
import type { VistaDeCompartirDelPerfil } from './vista-de-compartir-del-perfil'

type Props = Pick<
  PropsDeModalDeTu,
  'usuarioId' | 'nombre' | 'email' | 'avatarRuta' | 'avatarUrl' | 'actualizadoEn'
> & {
  // La zona horaria elegida (`null` = la de la empresa).
  zonaElegida: string | null
  vistaDeCompartir: VistaDeCompartirDelPerfil
  // Sólo con `leads.crear`: la fila «Nuevo lead abre en» y su selector.
  campoActivo?: CampoActivoEnElPerfil | undefined
  // Lo que puede hacer el botón de arriba del menú (las opciones de «Nuevo» de quien mira, con lo que dice cada una), en el orden de «Nuevo». Vacío: no hay tarjeta.
  accionesRapidas: readonly AccionRapidaDelPerfil[]
}

export type AccionRapidaDelPerfil = { clave: ClaveDeNuevo; rotulo: string }

const sinSuscripcion = () => () => undefined

// El tema vive en el navegador: en el servidor no se sabe cuál es, así que se lee al montar (mientras tanto, «…»).
function useTemaElegido() {
  const { theme } = useTheme()
  const montado = useSyncExternalStore(
    sinSuscripcion,
    () => true,
    () => false,
  )
  return montado ? (TEMAS.find((opcion) => opcion === theme) ?? null) : null
}

type PropsDePreferencias = Pick<Props, 'zonaElegida' | 'vistaDeCompartir' | 'campoActivo'> & {
  abrir: () => void
}

function Preferencias({ zonaElegida, vistaDeCompartir, campoActivo, abrir }: PropsDePreferencias) {
  const tema = textoDelTema(useTemaElegido())
  const { preferencia: densidad } = useDensidad()
  const porPagina = usePorPagina()
  const { zonaHoraria } = useRegional()
  const vistos = usePreferenciaDeVistos()
  return (
    <TarjetaEditable titulo="Preferencias" motivo={null} abrir={abrir}>
      <ValoresDeLaTarjeta
        filas={[
          { etiqueta: 'Tema', valor: tema ?? '…' },
          { etiqueta: 'Densidad', valor: textoDeLaDensidad(densidad) },
          { etiqueta: 'Ítems por página', valor: textoDeItemsPorPagina(porPagina.preferencia) },
          { etiqueta: 'Zona horaria', valor: textoDeLaZona(zonaElegida, zonaHoraria) },
          { etiqueta: 'Marcar lo que abrí', valor: textoDeVistos(vistos) },
          {
            etiqueta: 'Compartir abre en',
            valor: textoDeLaVistaDeCompartir(
              vistaDeCompartir.elegida,
              vistaDeCompartir.deLaEmpresa,
            ),
          },
          ...(campoActivo ? [{ etiqueta: 'Nuevo lead abre en', valor: campoActivo.resumen }] : []),
        ]}
      />
    </TarjetaEditable>
  )
}

// «Acción rápida» (docs/GLOSARIO.md): lo que hace el botón de arriba del menú. Sólo su «⋯»; el modal (`?panel=accion-rapida`) lo monta el marco, y esta tarjeta sigue
// lo que se elige en él (`useAccionRapida`).
function TarjetaDeLaAccionRapida({ acciones }: { acciones: readonly AccionRapidaDelPerfil[] }) {
  const { abrir } = usePanelPorUrl(PANEL_ACCION_RAPIDA)
  const { guardada } = useAccionRapida()
  const efectiva = accionRapidaEfectiva(
    acciones.map((accion) => accion.clave),
    guardada,
  )
  const rotulo = acciones.find((accion) => accion.clave === efectiva)?.rotulo ?? null
  return (
    <TarjetaEditable titulo="Acción rápida" motivo={null} abrir={abrir}>
      <ValoresDeLaTarjeta filas={[{ etiqueta: 'El botón del menú hace', valor: rotulo }]} />
    </TarjetaEditable>
  )
}

// Las tarjetas «Tú» (nombre y foto) y «Preferencias» de `/perfil`: lo guardado a la vista y «Editar» abre su modal (`?panel=tu|preferencias`), que se pide
// recién entonces. Cada una va dentro del tablero de la página (`<TarjetasDeAjustes>`).
export function TarjetasDelPerfil({
  zonaElegida,
  vistaDeCompartir,
  campoActivo,
  accionesRapidas,
  ...tu
}: Props) {
  const paneles = usePanelesDelPerfil()
  return (
    <>
      <TarjetaEditable titulo="Tú" motivo={null} abrir={paneles.tu.abrir}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar nombre={tu.nombre} url={tu.avatarUrl} lado={56} />
          <div className="grid min-w-0 gap-0.5">
            <span className="text-(length:--text-base) font-medium break-words text-(--color-ink)">
              {tu.nombre}
            </span>
            <span className="text-(length:--text-sm) break-all text-(--color-ink-faint)">
              {tu.email}
            </span>
          </div>
        </div>
      </TarjetaEditable>
      <Preferencias
        zonaElegida={zonaElegida}
        vistaDeCompartir={vistaDeCompartir}
        campoActivo={campoActivo}
        abrir={paneles.preferencias.abrir}
      />
      {accionesRapidas.length > 0 ? <TarjetaDeLaAccionRapida acciones={accionesRapidas} /> : null}
      {paneles.tu.montar ? (
        <ModalDeTuDiferido {...tu} abierto={paneles.tu.abierto} alCerrar={paneles.cerrar} />
      ) : null}
      {paneles.preferencias.montar ? (
        <ModalDePreferenciasDiferido
          zonaElegida={zonaElegida}
          vistaDeCompartir={vistaDeCompartir}
          campoActivo={campoActivo}
          abierto={paneles.preferencias.abierto}
          alCerrar={paneles.cerrar}
        />
      ) : null}
    </>
  )
}
