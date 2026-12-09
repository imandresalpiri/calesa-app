'use client'

import { useState } from 'react'
import { Campo } from '@/shared/ui/campo'
import { TarjetaDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import { LARGO_DEL_NOMBRE_DE_SALUDO, nombreDeSaludoEscrito } from '../../../entities/saludo'
import { useNombreDeSaludo } from '../hooks/use-nombre-de-saludo'

// «¿Cómo te saludamos?» en `/perfil`: guarda al escribir (`saludo.nombre`), sin modal ni «⋯». Vacío, manda el nombre del perfil.
export function TarjetaDelSaludo({ automatico }: { automatico: string | null }) {
  const { elegido, elegir } = useNombreDeSaludo()
  // Lo tecleado, con sus espacios: lo que se guarda y se saluda va limpio.
  const [texto, setTexto] = useState(elegido ?? '')
  return (
    <TarjetaDeAjustes titulo="¿Cómo te saludamos?">
      <Campo
        nombre="nombre-de-saludo"
        etiqueta="Nombre de saludo"
        autoComplete="nickname"
        maxLength={LARGO_DEL_NOMBRE_DE_SALUDO}
        placeholder={automatico ?? undefined}
        ayuda={
          automatico ? `Vacío, te saludamos «${automatico}».` : 'Vacío, te saludamos sin nombre.'
        }
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value)
          elegir(nombreDeSaludoEscrito(evento.target.value))
        }}
      />
    </TarjetaDeAjustes>
  )
}
