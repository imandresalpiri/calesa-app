'use client'

import { useState } from 'react'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { AccionSobreUnLead, GrupoDeNuevo } from './catalogo'
import {
  PANEL_NUEVO_DE_LA_BARRA,
  PANEL_NUEVO_EN_LA_AGENDA,
  PANEL_NUEVO_RECORDATORIO,
  PANEL_NUEVO_SEGUIMIENTO,
} from './panel'

// Qué panel de «Nuevo» está abierto y con qué se abrió: el grupo (la agenda) y el paso (la acción rápida de seguimiento o recordatorio abre
// el mismo modal ya en el paso de elegir el lead). Ambos se conservan mientras el modal se va, para que la lista no cambie en el cierre.
export function usePanelDeNuevo() {
  const general = usePanelPorUrl(PANEL_NUEVO_DE_LA_BARRA)
  const deLaAgenda = usePanelPorUrl(PANEL_NUEVO_EN_LA_AGENDA)
  const deSeguimiento = usePanelPorUrl(PANEL_NUEVO_SEGUIMIENTO)
  const deRecordatorio = usePanelPorUrl(PANEL_NUEVO_RECORDATORIO)
  const panel = [deSeguimiento, deRecordatorio, deLaAgenda].find((p) => p.abierto) ?? general
  const pasoAbierto: AccionSobreUnLead | null = deSeguimiento.abierto
    ? 'anotar-seguimiento'
    : deRecordatorio.abierto
      ? 'agendar-recordatorio'
      : null
  const [paso, setPaso] = useState<AccionSobreUnLead | null>(null)
  if (panel.abierto && paso !== pasoAbierto) {
    setPaso(pasoAbierto)
  }
  const [grupo, setGrupo] = useState<GrupoDeNuevo>(null)
  const grupoAbierto: GrupoDeNuevo = deLaAgenda.abierto ? 'agenda' : null
  if (panel.abierto && grupo !== grupoAbierto) {
    setGrupo(grupoAbierto)
  }
  return { panel, abrirGeneral: general.abrir, paso, grupo }
}
