'use client'

import { ToqueDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { ModalDeFichaCompletaDiferido } from './diferidos'
import type { PropsDeLaFichaCompleta } from './modal-de-ficha-completa'
import { useFichaCompleta } from './use-ficha-completa'

// La ficha completa abierta desde otra pantalla (la cabecera de la unidad en `logistica`, que la recibe como ranura: `logistica` no importa `vehiculos`): un toque que cubre a quien
// lo contiene (debe ser `relative`) y abre la ficha en `?ver=ficha`, con «Abrir en Vehículos» en el pie. El modal llega al abrirse (`diferido()`); Esc y «atrás» lo cierran y el
// foco vuelve al toque.
export function FichaCompletaDeLaUnidad(props: PropsDeLaFichaCompleta) {
  const ficha = useFichaCompleta()
  const montar = useAbiertoAlgunaVez(ficha.abierto)
  return (
    <>
      <ToqueDeLaTarjeta
        etiqueta={`Ver la ficha de ${props.vehiculo.titulo}`}
        abrir={() => {
          ficha.abrir()
        }}
        datosDelBoton={{ 'data-abre-la-ficha': '' }}
      />
      {montar ? (
        <ModalDeFichaCompletaDiferido {...props} abierto={ficha.abierto} alCerrar={ficha.cerrar} />
      ) : null}
    </>
  )
}
