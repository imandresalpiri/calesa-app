'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { conteoEnFrase, type ConteoAcotado } from '@/shared/lib/conteo'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { Button } from '@/shared/ui/button'
import { useRegional } from '@/shared/ui/regional'
import { FILTRO_TACHADOS } from '../../../entities/filtros-de-marcas'

// Llevar el listado a «Mostrarlos también»: vuelve a la primera página con los tachados adentro.
export function useMostrarTachados() {
  const [, setParametros] = useQueryStates(
    { [FILTRO_TACHADOS]: parseAsString, [CLAVE_DE_CURSOR]: parseAsString },
    { shallow: false },
  )
  return () => {
    void setParametros({ [FILTRO_TACHADOS]: 'incluir', [CLAVE_DE_CURSOR]: null })
  }
}

// Si los filtros ordenan no dejan a nadie afuera: los ocultos son todos, no sólo «los que coinciden».
export function textoDeOcultos(
  ocultos: ConteoAcotado,
  { ordena, locale }: { ordena: boolean; locale: string },
): string {
  if (ocultos.n === 1 && !ocultos.hayMas) {
    return `1 lead${ordena ? '' : ' que coincide'} está oculto porque lo tachaste.`
  }
  const cuantos = conteoEnFrase(ocultos, { locale }).replace(/^./, (c) => c.toUpperCase())
  return `${cuantos} leads${ordena ? '' : ' que coinciden'} están ocultos porque los tachaste.`
}

// Una línea discreta arriba de la lista: cuántos de los que cumplen los filtros quedaron afuera por
// tachados (sólo los que quien mira ve), con «Mostrarlos». Mientras se busca no se ocultan, así que
// no aparece.
export function AvisoDeTachadosOcultos(props: { ocultos: ConteoAcotado; ordena: boolean }) {
  const { ocultos, ordena } = props
  const mostrar = useMostrarTachados()
  const { locale } = useRegional()
  if (ocultos.n === 0) {
    return null
  }
  return (
    <p
      role="status"
      className="flex flex-wrap items-center gap-x-2 text-(length:--text-sm) text-(--color-ink-soft)"
    >
      {textoDeOcultos(ocultos, { ordena, locale })}
      <Button type="button" variant="link" className="h-11 px-0 md:h-auto" onClick={mostrar}>
        Mostrarlos
      </Button>
    </p>
  )
}
