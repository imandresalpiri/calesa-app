// El saludo de la barra superior (docs/GLOSARIO.md › «Saludo»): qué se dice según la hora del dispositivo y con qué nombre. Sin E/S y
// sin dependencias: lo importa el marco, así que viaja en todas las pantallas (la lista de nombres de pila va aparte, `nombre-de-pila.ts`).

export const CLAVE_DEL_NOMBRE_DE_SALUDO = 'saludo.nombre'
export const LARGO_DEL_NOMBRE_DE_SALUDO = 20

export type Saludo = 'Buen día' | 'Buenas tardes' | 'Buenas noches'

// 05:00–11:59 «Buen día», 12:00–18:59 «Buenas tardes», 19:00–04:59 «Buenas noches».
export function saludoDelMomento(momento: Date): Saludo {
  const hora = momento.getHours()
  if (hora >= 5 && hora < 12) {
    return 'Buen día'
  }
  return hora >= 12 && hora < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function textoDelSaludo(saludo: Saludo, nombre: string | null): string {
  return nombre ? `${saludo}, ${nombre}` : saludo
}

// Lo escrito en «¿Cómo te saludamos?» como se guarda: sin espacios de más y hasta el tope. Vacío = sin elegir (`null`).
export function nombreDeSaludoEscrito(texto: string): string | null {
  const limpio = texto.replaceAll(/\s+/gu, ' ').trim().slice(0, LARGO_DEL_NOMBRE_DE_SALUDO).trim()
  return limpio === '' ? null : limpio
}
