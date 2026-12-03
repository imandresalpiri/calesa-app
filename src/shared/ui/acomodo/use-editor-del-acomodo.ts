'use client'

import { useMemo, useState } from 'react'
import type { Direccion, Posicion, Tamano } from '@/shared/lib/rejilla/rejilla'
import { avisarConDeshacer } from '@/shared/ui/toasts'
import type { AcomodoDelAlta, LecturaDelAcomodo, PiezaDelAcomodo } from '@/shared/lib/acomodo/forma'
import {
  agregarTarjeta,
  cambiarTamanoDeTarjeta,
  cambiarTexto,
  devolverTarjeta,
  moverTarjetaA,
  moverTarjetaConTeclas,
  quitarTarjeta,
  tamanoQueEntraLaTarjeta,
  type Edicion,
} from '@/shared/lib/acomodo/edicion'
import {
  completarElAcomodo,
  nombresDelAcomodo,
  type ModeloDelAcomodo,
} from '@/shared/lib/acomodo/modelo'
import { camposDelEditor } from './campos-del-editor'
import { enfocarLaPieza } from './enfocar-la-pieza'
import { ladosDelEditor } from './lados-del-editor'
import { useGuardadoDelAcomodo, type ComoSeGuarda } from './use-guardar-acomodo'
import { usePiezaDelAcomodo } from './use-pieza-del-acomodo'

const estaEnElAcomodo = (a: AcomodoDelAlta, p: PiezaDelAcomodo) =>
  p.tipo === 'tarjeta'
    ? a.tarjetas.some((t) => t.id === p.id)
    : a.tarjetas.some((t) => t.campos.some((c) => c.clave === p.clave))

type Args = {
  lectura: LecturaDelAcomodo
  actualizadoEn: string
  modelo: ModeloDelAcomodo
  comoSeGuarda: ComoSeGuarda
}

// El editor del acomodo entero: el acomodo de trabajo (lo leído al día con los campos: `completarElAcomodo()`), la pieza elegida (`?pieza=`), lo que se
// anuncia y cada edición (puras, en `@/shared/lib/acomodo/edicion*.ts`: lo que no se hace se anuncia con su porqué y no cambia nada). Mientras guarda,
// nada cambia.
export function useEditorDelAcomodo({ lectura, actualizadoEn, modelo, comoSeGuarda }: Args) {
  const [inicial] = useState(() => completarElAcomodo(lectura, modelo))
  const [trabajo, setTrabajo] = useState<AcomodoDelAlta>(inicial)
  const [anuncio, setAnuncio] = useState('')
  const nombres = useMemo(() => nombresDelAcomodo(trabajo, modelo), [trabajo, modelo])
  const { pieza, elegir } = usePiezaDelAcomodo()
  // Una `?pieza=` que no está en el acomodo (una tarjeta quitada, un enlace viejo) no elige nada.
  const elegida = pieza !== null && estaEnElAcomodo(trabajo, pieza) ? pieza : null
  const guardado = useGuardadoDelAcomodo({
    estado: lectura.estado,
    actualizadoEn,
    modelo,
    comoSeGuarda,
    inicial,
    trabajo,
    alReemplazar: setTrabajo,
  })
  const ocupado = guardado.enCurso

  const aplicar = (edicion: Edicion) => {
    if (ocupado) return
    if (edicion.acomodo !== null) setTrabajo(edicion.acomodo)
    if (edicion.anuncio !== null) setAnuncio(edicion.anuncio)
  }
  // Tras moverla con el teclado el foco sigue en ella (un control que cambió de tarjeta se volvió a montar).
  const conFoco = (edicion: Edicion, pieza: PiezaDelAcomodo) => {
    aplicar(edicion)
    if (edicion.acomodo !== null) enfocarLaPieza(pieza)
  }

  return {
    trabajo,
    modelo,
    nombres,
    elegida,
    elegir,
    anuncio,
    anunciar: setAnuncio,
    ocupado,
    guardado,
    // Las tarjetas.
    moverTarjetaA: (id: string, posicion: Posicion) => {
      aplicar(moverTarjetaA(trabajo, id, posicion, nombres))
    },
    moverTarjetaConTeclas: (id: string, direccion: Direccion) => {
      conFoco(moverTarjetaConTeclas(trabajo, id, direccion, nombres), { tipo: 'tarjeta', id })
    },
    tamanoQueEntra: (id: string, pedido: Partial<Tamano>) =>
      tamanoQueEntraLaTarjeta(trabajo, id, pedido),
    cambiarTamano: (id: string, pedido: Partial<Tamano>) => {
      aplicar(cambiarTamanoDeTarjeta(trabajo, id, pedido, nombres))
    },
    cambiarTamanoUnPaso: (id: string, lado: keyof Tamano, paso: -1 | 1) => {
      const t = trabajo.tarjetas.find((x) => x.id === id)
      if (t !== undefined)
        aplicar(cambiarTamanoDeTarjeta(trabajo, id, { [lado]: t[lado] + paso }, nombres))
    },
    cambiarTexto: (id: string, cambio: { titulo?: string | null; nota?: string | null }) => {
      if (!ocupado) setTrabajo(cambiarTexto(trabajo, id, cambio))
    },
    // «Agregar tarjeta»: queda elegida, con el foco en ella.
    agregar: () => {
      const r = agregarTarjeta(trabajo)
      aplicar(r)
      if (r.id === null) return
      const pieza: PiezaDelAcomodo = { tipo: 'tarjeta', id: r.id }
      elegir(pieza)
      enfocarLaPieza(pieza)
    },
    // Quitar (sólo una vacía) se hace en el acto y ofrece «Deshacer».
    quitar: (id: string) => {
      const quitada = trabajo.tarjetas.find((t) => t.id === id)
      const r = quitarTarjeta(trabajo, id, nombres)
      aplicar(r)
      if (r.acomodo === null || quitada === undefined) return
      if (elegida?.tipo === 'tarjeta' && elegida.id === id) elegir(null)
      avisarConDeshacer(r.anuncio ?? '', () => {
        setTrabajo((a) => devolverTarjeta(a, quitada) ?? a)
      })
    },
    // Los controles.
    ...camposDelEditor({ trabajo, nombres, aplicar, conFoco }),
    ...ladosDelEditor({ trabajo, nombres, aplicar }),
  }
}

export type EditorDelAcomodo = ReturnType<typeof useEditorDelAcomodo>
