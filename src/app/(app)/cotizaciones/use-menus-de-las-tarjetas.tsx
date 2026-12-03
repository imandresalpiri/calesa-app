'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import type { MenuDeUnaFila } from '@/modules/cotizaciones/pantallas/listado'
import { leerMenusDeLasTarjetas } from './menus-de-las-tarjetas'
import { useMenusDeLasFilas } from './use-menus-de-las-filas'

type Fila = { id: string; numero: number }

// El «⋯» de las tarjetas de una ficha (la del lead o la del vehículo, que leen sus tarjetas desde el navegador): el servidor calcula lo que ofrece cada una
// (`leerMenusDeLasTarjetas()`, una vez por conjunto de tarjetas y otra tras cada cambio) y `useMenusDeLasFilas()` lo dibuja con las acciones y los diálogos de siempre. Mientras llega,
// o si falla, las tarjetas van sin «⋯» y el espacio de su esquina no se reserva (`EsquinaDeAcciones` vacía no ocupa), porque flota sobre la imagen.
function useMenusDeLasTarjetas(
  filas: readonly Fila[],
  alReleer: () => void,
  conDialogoDeCompartir: boolean,
) {
  const [menus, setMenus] = useState<Readonly<Record<string, MenuDeUnaFila>>>({})
  const [version, setVersion] = useState(0)
  const clave = filas.map((fila) => fila.id).join(',')
  const leer = useEffectEvent(async (ids: string[]) => {
    const lectura = await leerMenusDeLasTarjetas(ids).catch(() => null)
    return lectura?.ok === true ? lectura.data : null
  })
  useEffect(() => {
    if (clave === '') {
      return
    }
    let vigente = true
    void leer(clave.split(',')).then((leidos) => {
      if (vigente && leidos !== null) {
        setMenus(leidos)
      }
    })
    return () => {
      vigente = false
    }
  }, [clave, version])
  return useMenusDeLasFilas(filas, menus, {
    conDialogoDeCompartir,
    alCambiar: () => {
      setVersion((v) => v + 1)
      alReleer()
    },
  })
}

// Las dos fichas, cada una con su `use…` de nivel superior (un hook no se llama dentro de una flecha anónima): el lead monta el diálogo de «Compartir» con las tarjetas; el
// vehículo ya lo tiene en sus paneles.
export function useMenusDeLasTarjetasDelLead(filas: readonly Fila[], alReleer: () => void) {
  return useMenusDeLasTarjetas(filas, alReleer, true)
}

export function useMenusDeLasTarjetasDelVehiculo(filas: readonly Fila[], alReleer: () => void) {
  return useMenusDeLasTarjetas(filas, alReleer, false)
}
