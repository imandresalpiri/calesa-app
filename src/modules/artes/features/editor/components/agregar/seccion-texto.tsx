'use client'

import { BracesIcon, TypeIcon } from 'lucide-react'
import { BuscadorDeDatos } from '@/shared/ui/editor-con-variables'
import { datosDelBuscador } from '../../../../entities/datos/datos-del-buscador'
import { textoDeLaVariable } from '../../../../entities/editor/agregar-en-el-panel'
import type { DatosEnElEditor } from '../../tipos'
import { BotonDeAgregar } from './boton-de-agregar'
import { SeccionDeAgregar, type PropsDeLaSeccion } from './seccion-de-agregar'

type Props = PropsDeLaSeccion & { datos: DatosEnElEditor }

// «Texto» en «Agregar»: un texto libre y un solo «Texto con datos» (docs/GLOSARIO.md › «Elemento con datos»): un buscador con todos los datos que
// el arte llena en el origen de la plantilla (`datosDelBuscador`: el vehículo, la ficha del origen, la cotización con las celdas de la elegida,
// el cliente, quien comparte y la empresa, de a 50), que agrega un texto con su `{clave}`, y los más usados a la vista como atajos. Con cientos
// de datos la sección mide lo mismo. Apagado (sólo lectura, el tope de capas) sigue enfocable y dice su motivo.
export function SeccionTexto({ motivo, alAgregar, datos }: Props) {
  const celdas = Object.keys(datos.datos.cotizacion?.celdas ?? {})
  const lista = datosDelBuscador(datos.catalogo, { origen: datos.origen.nombre, celdas })
  const agregarDato = (clave: string) => {
    alAgregar({ tipo: 'texto', texto: textoDeLaVariable(clave) })
  }
  return (
    <SeccionDeAgregar titulo="Texto">
      <BotonDeAgregar
        etiqueta="Texto"
        Icono={TypeIcon}
        motivo={motivo}
        alHacer={() => {
          alAgregar({ tipo: 'texto' })
        }}
      />
      {motivo === null ? (
        <BuscadorDeDatos
          datos={lista}
          etiqueta="Texto con datos"
          alElegir={agregarDato}
          variante="fila"
        />
      ) : (
        <BotonDeAgregar
          etiqueta="Texto con datos"
          Icono={BracesIcon}
          motivo={motivo}
          alHacer={() => undefined}
        />
      )}
      <p className="px-2 text-(length:--text-xs) text-(--color-ink-soft)">
        Con un dato que se llena al compartir:
      </p>
      <ul className="grid grid-cols-[minmax(0,1fr)]">
        {lista
          .filter((dato) => dato.atajo === true)
          .map((dato) => (
            <li key={dato.clave} className="min-w-0">
              <BotonDeAgregar
                etiqueta={dato.etiqueta}
                Icono={BracesIcon}
                detalle={textoDeLaVariable(dato.clave)}
                motivo={motivo}
                alHacer={() => {
                  agregarDato(dato.clave)
                }}
              />
            </li>
          ))}
      </ul>
    </SeccionDeAgregar>
  )
}
