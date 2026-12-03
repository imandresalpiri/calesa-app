// Lo contrario de unos filtros del listado de leads, como un `or()` de PostgREST: el resto de un listado que ordena por ellos (`?modo=ordenar`). Cada término lleva su
// `is.null` (o un `not.is.true`): un lead sin el dato no cumple, y sin él quedaría fuera de los dos grupos. `e2e/leads-filtros-como-orden-postgrest.spec.ts` lo prueba
// contra la base. Sin `server-only`, como `condiciones.ts`.
import { citar, complementoDeAtributo } from '@/shared/lib/supabase/consultas'
import type { CondicionDeFiltro, CondicionDeLead } from '../../entities/filtros'

type DeCampo = Extract<
  CondicionDeLead,
  {
    tipo:
      'atributos_contienen' | 'atributo_rango_numero' | 'atributo_rango_texto' | 'atributo_texto'
  }
>

// Un filtro por un campo del layout: se traduce con lo compartido, sobre su columna.
export function esDeCampo(condicion: CondicionDeLead): condicion is DeCampo {
  return 'columna' in condicion && condicion.tipo !== 'columna_en'
}

type De<Tipo extends CondicionDeFiltro['tipo']> = Extract<CondicionDeFiltro, { tipo: Tipo }>

const lista = (valores: readonly string[]) => valores.map(citar).join(',')

function deSinSeguimiento({ valor, creadosAntesDe }: De<'sin_seguimiento'>): string[] {
  const borde = citar(creadosAntesDe)
  return valor
    ? ['ultimo_seguimiento_en.not.is.null', `creado_en.gte.${borde}`]
    : [`and(ultimo_seguimiento_en.is.null,creado_en.lt.${borde})`]
}

function deUltimoSeguimiento(condicion: De<'ultimo_seguimiento'>): string[] {
  return [
    'desde' in condicion
      ? `ultimo_seguimiento_en.lt.${citar(condicion.desde)}`
      : `ultimo_seguimiento_en.gte.${citar(condicion.antesDe)}`,
    'ultimo_seguimiento_en.is.null',
  ]
}

function terminosDe(condicion: CondicionDeFiltro): string[] {
  if (esDeCampo(condicion)) {
    return complementoDeAtributo(condicion, condicion.columna)
  }
  switch (condicion.tipo) {
    case 'columna_en':
      return [
        `${condicion.columna}.not.in.(${lista(condicion.valores)})`,
        `${condicion.columna}.is.null`,
      ]
    case 'en_cartera':
      return ['en_cartera.not.is.true']
    case 'sin_seguimiento':
      return deSinSeguimiento(condicion)
    case 'ultimo_seguimiento':
      return deUltimoSeguimiento(condicion)
    case 'tachado':
      return [`esta_tachado.not.is.${String(condicion.valor)}`]
    case 'favorito':
      return [`es_favorito.not.is.${String(condicion.valor)}`]
    case 'etiquetas':
      return [`etiquetas.not.ov.${citar(`{${condicion.ids.join(',')}}`)}`, 'etiquetas.is.null']
  }
}

// No cumplir todos los filtros es no cumplir alguno: un solo `or()` con los términos de todos, en su orden (la cartera va antes que un campo privado: fuera de ella
// no hace falta calcular `atributos`).
export function complementoDeCondiciones(condiciones: readonly CondicionDeFiltro[]): string {
  return condiciones.flatMap(terminosDe).join(',')
}
