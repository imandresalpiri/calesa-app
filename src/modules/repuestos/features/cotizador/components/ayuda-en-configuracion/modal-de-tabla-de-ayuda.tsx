'use client'

import { Campo } from '@/shared/ui/campo'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { Interruptor } from '@/shared/ui/interruptor'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { LARGO_DEL_TITULO_DE_AYUDA, type TablaDeAyuda } from '../../../../entities/cotizador/ayuda'
import { useFormularioDeTablaDeAyuda } from '../../hooks/use-formulario-de-tabla-de-ayuda'
import { FilasDeLaTablaDeAyuda } from './filas-de-la-tabla-de-ayuda'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Nula = «Agregar tabla de ayuda».
  tabla: TablaDeAyuda | null
  // Los códigos de las monedas activas, en su orden: al crear se elige una.
  monedasActivas: readonly string[]
  noDisponible: string | null
}

const ID_TITULO = 'tabla-de-ayuda-titulo'

// «Agregar tabla de ayuda» y «Editar…» (`?panel=ayuda-al-cotizar&tabla=<id|nueva>`): título, moneda (sólo al crear: después no cambia), «Activa» y las
// filas. Sin «Eliminar»: una que sobra se desactiva y se reusa.
export function ModalDeTablaDeAyuda({
  abierto,
  alCerrar,
  tabla,
  monedasActivas,
  noDisponible,
}: Props) {
  const f = useFormularioDeTablaDeAyuda({
    tabla,
    monedaInicial: monedasActivas[0] ?? '',
    abierto,
    alCerrar,
  })
  return (
    <ModalDeFormulario
      id="tabla-de-ayuda"
      abierto={abierto}
      alCerrar={alCerrar}
      ancho="amplio"
      completoEnCelular
      titulo={tabla ? 'Editar tabla de ayuda' : 'Agregar tabla de ayuda'}
      descripcion="Precios de referencia que se ven junto a la hoja al cotizar. No cambian la fórmula."
      focoInicial={() => document.getElementById(ID_TITULO)}
      formulario={f}
      noDisponible={noDisponible}
      guardar={
        tabla
          ? { etiqueta: 'Guardar', enCurso: 'Guardando…' }
          : { etiqueta: 'Agregar', enCurso: 'Agregando…' }
      }
    >
      <Campo
        nombre={ID_TITULO}
        etiqueta="Título"
        autoComplete="off"
        maxLength={LARGO_DEL_TITULO_DE_AYUDA * 2}
        value={f.valores.titulo}
        onChange={(e) => {
          f.escribir({ titulo: e.target.value })
        }}
        error={f.errores['titulo']}
      />
      {tabla ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          {`Moneda: ${tabla.moneda}. No cambia después de crearla.`}
        </p>
      ) : (
        <CampoSeleccion
          nombre="tabla-de-ayuda-moneda"
          etiqueta="Moneda"
          opciones={monedasActivas.map((m) => ({ valor: m, etiqueta: m }))}
          value={f.valores.moneda}
          onChange={(e) => {
            f.escribir({ moneda: e.target.value })
          }}
          error={f.errores['moneda']}
          ayuda="Al cotizar se ve en las cotizaciones de esta moneda. No cambia después."
        />
      )}
      <Interruptor
        titulo="Activa"
        ayuda="Una desactivada no se ve al cotizar."
        valor={f.valores.activa}
        alCambiar={(activa) => {
          f.escribir({ activa })
        }}
      />
      <FilasDeLaTablaDeAyuda
        filas={f.valores.filas}
        errores={f.errores}
        alEscribir={f.escribirFila}
        alAgregar={f.agregarFila}
        alQuitar={f.quitarFila}
        alMover={f.moverFila}
      />
    </ModalDeFormulario>
  )
}
