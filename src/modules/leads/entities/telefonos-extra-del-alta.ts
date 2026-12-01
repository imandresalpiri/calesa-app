// Los teléfonos extra de «Nuevo lead» (docs/GLOSARIO.md › «Teléfono extra»): entran con el lead, en la misma transacción
// (`crear_lead` con `telefonos_extra`, que los guarda por `lead_telefono_guardar`). Acá se valida lo que se ve antes de enviar, con los
// mismos textos que la base; un choque con otro lead lo dice la base al guardar. Nada de React.
import { normalizarTelefono } from './telefono'
import { MOTIVO_DE_TELEFONO_REPETIDO, motivoDeTope } from './telefonos'

// Uno escrito en el alta. El id lo pone el navegador al agregar la fila: reintentar el alta no lo duplica.
export type TelefonoExtraDelAlta = { id: string; telefono: string }

// La clave del formulario de cada fila: la misma que pone la base en el `hint` (`telefonos_extra.<i>`, desde 0).
export const claveDeTelefonoExtra = (i: number) => `telefonos_extra.${String(i)}`

// Una fila agregada y sin escribir no se envía callada: se pide llenarla o quitarla.
export const MOTIVO_DE_EXTRA_VACIO = 'Escribe el teléfono o quítalo.'

// Espejo del choque que re-lanza `_lead_crear()` con el `hint` de la fila.
export const MOTIVO_DE_EXTRA_DE_OTRO_LEAD = 'Ese teléfono extra ya es de otro lead.'

export type EntradaDeExtras = {
  lista: readonly TelefonoExtraDelAlta[]
  // `ajustes_leads.telefonos_extra_maximo`: la base lo vuelve a aplicar.
  maximo: number
  telefonoCc: string | null
  // El principal ya normalizado, si se pudo: uno igual es «ya está en este lead».
  principal: string | null
}

// Cada fila: escrita, bien formada, distinta del principal y de las anteriores, y dentro del tope. Escribe el primer motivo de cada fila
// en `motivos` y devuelve lo que viaja (lo escrito, sin los espacios de los bordes: la base lo normaliza).
export function validarTelefonosExtra(
  { lista, maximo, telefonoCc, principal }: EntradaDeExtras,
  motivos: Record<string, string>,
): TelefonoExtraDelAlta[] {
  const vistos = new Set(principal === null ? [] : [principal])
  return lista.map(({ id, telefono }, i) => {
    const escrito = telefono.trim()
    const clave = claveDeTelefonoExtra(i)
    const normalizado = normalizarTelefono(telefonoCc, escrito)
    if (escrito === '') {
      motivos[clave] = MOTIVO_DE_EXTRA_VACIO
    } else if (!normalizado.ok) {
      motivos[clave] = normalizado.motivo
    } else if (vistos.has(normalizado.numero)) {
      motivos[clave] = MOTIVO_DE_TELEFONO_REPETIDO
    } else if (i >= maximo) {
      motivos[clave] = motivoDeTope(maximo)
    }
    if (normalizado.ok) {
      vistos.add(normalizado.numero)
    }
    return { id, telefono: escrito }
  })
}
