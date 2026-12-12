'use client'

import { useState } from 'react'
import { enviarAccion, type Envio } from '@/shared/lib/enviar-accion'
import { useRegional } from '@/shared/ui/regional'
import { avisarExito } from '@/shared/ui/toasts'
import { useBorradorDeEstado } from '@/shared/ui/use-borrador-de-estado'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import type { TablaDeAyuda } from '../../../entities/cotizador/ayuda'
import { leerDecimal } from '../../../entities/cotizador/configuracion'
import {
  FILA_VACIA,
  borradorNuevo,
  campoDelBorrador,
  claveNuevaDeFila,
  moverFila,
  paraEditarLaTabla,
  validarTablaDeAyuda,
  type BorradorDeFila,
  type BorradorDeTablaDeAyuda,
} from '../../../entities/cotizador/formulario-de-ayuda'
import { guardarTablaDeAyuda } from '../actions/guardar-tabla-de-ayuda'

type Args = {
  // Nula = «Agregar tabla de ayuda». Tras «Recargar» llega la versión nueva sin remontar: lo escrito queda.
  tabla: TablaDeAyuda | null
  // La moneda que se ofrece primero al crear.
  monedaInicial: string
  abierto: boolean
  alCerrar: () => void
}

const MENSAJE_DE_VALIDACION = 'Revisa los datos de la tabla de ayuda.'

type Motivos = { errores: Record<string, string>; quitarMotivo: (clave: string) => void }
type Cambiar = (cambiar: (antes: BorradorDeTablaDeAyuda) => BorradorDeTablaDeAyuda) => void

// Escribir, agregar, quitar y mover filas. Al agregar, quitar o mover cambian los índices: los motivos de las filas ya no apuntan a la correcta.
function edicionDeLasFilas(cambiar: Cambiar, motivos: Motivos) {
  const cambiarFilas = (filas: (antes: BorradorDeFila[]) => BorradorDeFila[]) => {
    cambiar((antes) => ({ ...antes, filas: filas(antes.filas) }))
    for (const clave of Object.keys(motivos.errores)) {
      if (clave === 'filas' || clave.startsWith('filas.')) motivos.quitarMotivo(clave)
    }
  }
  return {
    escribirFila: (i: number, cambios: Partial<Omit<BorradorDeFila, 'clave'>>) => {
      cambiar((antes) => ({
        ...antes,
        filas: antes.filas.map((f, j) => (j === i ? { ...f, ...cambios } : f)),
      }))
      for (const campo of Object.keys(cambios)) motivos.quitarMotivo(`filas.${String(i)}.${campo}`)
    },
    agregarFila: () => {
      cambiarFilas((filas) => [...filas, { clave: claveNuevaDeFila(filas), ...FILA_VACIA }])
    },
    quitarFila: (i: number) => {
      cambiarFilas((filas) => filas.filter((_, j) => j !== i))
    },
    moverFila: (i: number, hacia: 'arriba' | 'abajo') => {
      cambiarFilas((filas) => moverFila(filas, i, hacia))
    },
  }
}

// La base nombra la fila por su lugar en lo que se mandó (sin las vacías): vuelve a la del borrador.
function enLasFilasDelBorrador(hecho: Envio<TablaDeAyuda>, indices: readonly number[]) {
  if (hecho.ok || !('porCampo' in hecho) || !hecho.porCampo) return hecho
  const porCampo = Object.fromEntries(
    Object.entries(hecho.porCampo).map(([campo, m]) => [campoDelBorrador(campo, indices), m]),
  )
  return { ...hecho, porCampo }
}

// El formulario de una tabla de ayuda: título, moneda (sólo al crear), «Activa» y sus filas. Pasa de 6 campos: guarda su borrador en `sessionStorage`
// (`repuestos.ayuda-al-cotizar.<id|nueva>`), que se borra al guardar o al descartar. El envío lleva la versión (PT409 con «Recargar», que conserva lo
// escrito) y, sin red, espera y reintenta al volver (`useEnvioConVersion`).
export function useFormularioDeTablaDeAyuda({ tabla, monedaInicial, abierto, alCerrar }: Args) {
  const { locale } = useRegional()
  const [id] = useState(() => tabla?.id ?? crypto.randomUUID())
  const [inicial] = useState<BorradorDeTablaDeAyuda>(() =>
    tabla ? paraEditarLaTabla(tabla, locale) : borradorNuevo(monedaInicial),
  )
  const [valores, setValores] = useState<BorradorDeTablaDeAyuda>(inicial)
  const leer = () =>
    validarTablaDeAyuda(valores, (texto, campo) => leerDecimal(texto, campo, locale))

  const borrador = useBorradorDeEstado({
    clave: `repuestos.ayuda-al-cotizar.${tabla?.id ?? 'nueva'}`,
    valores,
    guardado: inicial,
    alReponer: (cambios) => {
      // Al editar, la moneda es la de la tabla aunque el borrador diga otra.
      setValores((antes) => ({ ...antes, ...cambios, ...(tabla ? { moneda: tabla.moneda } : {}) }))
    },
  })

  const envio = useEnvioConVersion<TablaDeAyuda>({
    abierto,
    hayCambios: JSON.stringify(valores) !== JSON.stringify(inicial),
    version: tabla?.actualizadoEn ?? null,
    validar: () => {
      const leido = leer()
      return leido.ok ? null : leido.errores
    },
    pedir: async (): Promise<Envio<TablaDeAyuda>> => {
      const leido = leer()
      if (!leido.ok) {
        return { ok: false, error: { codigo: 'validacion', mensaje: MENSAJE_DE_VALIDACION } }
      }
      const hecho = await enviarAccion(
        guardarTablaDeAyuda({ ...leido.datos, id, actualizadoEn: tabla?.actualizadoEn ?? null }),
        MENSAJE_DE_VALIDACION,
      )
      return enLasFilasDelBorrador(hecho, leido.indices)
    },
    alGuardar: () => {
      borrador.limpiar()
      avisarExito(tabla ? 'Tabla de ayuda guardada.' : 'Tabla de ayuda agregada.')
      alCerrar()
    },
  })

  return {
    ...envio,
    descartarBorrador: borrador.limpiar,
    valores,
    escribir: (cambios: Partial<Omit<BorradorDeTablaDeAyuda, 'filas'>>) => {
      setValores((antes) => ({ ...antes, ...cambios }))
      for (const clave of Object.keys(cambios)) envio.quitarMotivo(clave)
    },
    ...edicionDeLasFilas(setValores, envio),
  }
}
