// Los topes y los puntos de la elección de `eleccion.mjs`.

export const TOPE = 40
export const COMUN_AL_NOMBRAR = 12
export const COMUN_AL_ATRAPAR = 40
export const RUTAS_DE_TODA_PANTALLA = 6
// Lo que entra aunque pase de TOPE: los specs de las pantallas tocadas que nombran un texto que la rama quita o pasa al «⋯» (cuentan para
// el tope de los demás, hasta FORZADOS_DE_TEXTO; si el CI corre el e2e, los que entran sólo por un texto quitado no corren en local) y los de presupuesto de esas pantallas (no cuentan).
export const FORZADOS_DE_TEXTO = TOPE
// Los specs de las clases de `clases.mjs` que entran aunque el tope esté lleno de textos y presupuestos.
export const RESERVA_DE_CLASES = 12

// Los puntos de cada razón, por lo seguro de la evidencia: el orden en que entran al tope. Un texto cuenta entero en las pantallas que
// lo dibujan (las rutas a las que llega su archivo, o toda pantalla) y poco en las demás. Las palabras que el nombre del spec comparte
// con lo tocado (`vehiculos/[id]/` → vehiculos, ficha) suman y desempatan.
export const PUNTOS = {
  cambio: 1000, // cambió el spec o un ayudante suyo
  quitado: 80, // nombra un texto que se fue…
  movido: 80, // … o que pasó al «⋯» (se agrega como línea de un menú y lo nombran muchos specs: dejó de estar a la vista)
  inicio: 70, // un localizador no exacto que el texto nuevo cumple desde su comienzo («Recargar» en «Recargar la página»)
  presupuestos: 70, // cambió el marco: los specs que miden presupuestos en toda pantalla (el JS del marco los mueve)…
  marco: 65, // … y los que prueban el marco
  palabra: 60, // un localizador no exacto que el texto nuevo cumple como palabra entera
  nombra: 50, // nombra un texto agregado
  parte: 40, // un localizador no exacto que el texto nuevo cumple a mitad de palabra
  dirigido: 30, // nombra el módulo, la ruta o la función tocada…
  dirigidoChico: 240, // … más esto repartido entre los specs que trae su archivo…
  dirigidoTope: 90, // … sin pasar de esto
  pantalla: 20, // pasa por una pantalla que usa el compartido tocado
  otraPantalla: 15, // un texto de otra pantalla
  palabraDelNombre: 10,
}

// Cuántos de los specs que corren entraron por cada clase.
export const conteoPorClase = (elegidos, porClase) => {
  const n = { url: 0, migración: 0, lista: 0, semilla: 0, defecto: 0 }
  for (const [spec, hechas] of porClase)
    if (elegidos.has(spec)) for (const clase of Object.keys(hechas)) n[clase] += 1
  return n
}

/**
 * Qué specs corren, de los `ordenados` por puntos: los de texto (hasta FORZADOS_DE_TEXTO, que cuentan para el tope) y los de presupuesto (no
 * cuentan); una reserva de las clases de `clases.mjs`, los más fuertes de ellas, que entra aunque textos y presupuestos llenen el tope (con una
 * rama grande lo agotan antes de llegar a ellas) y no cuenta para él; y el resto, hasta el tope.
 */
export function elegirConTope({ ordenados, porTexto, porPresupuesto, porClase, tope }) {
  const dePresupuesto = ordenados.filter((s) => porPresupuesto.has(s))
  const deTexto = ordenados
    .filter((s) => porTexto.has(s) && !porPresupuesto.has(s))
    .slice(0, FORZADOS_DE_TEXTO)
  const fuerzaDeClase = (s) =>
    Math.max(...Object.values(porClase.get(s) ?? {}).map((c) => c.puntos))
  const deClases = ordenados
    .filter((s) => porClase.has(s) && !porTexto.has(s) && !porPresupuesto.has(s))
    .sort((a, b) => fuerzaDeClase(b) - fuerzaDeClase(a))
    .slice(0, RESERVA_DE_CLASES)
  const delResto = ordenados
    .filter((s) => !porTexto.has(s) && !porPresupuesto.has(s) && !deClases.includes(s))
    .slice(0, Math.max(0, tope - deTexto.length))
  const elegidosFinal = new Set([...deTexto, ...dePresupuesto, ...deClases, ...delResto])
  return { dePresupuesto, deTexto, deClases, delResto, elegidosFinal }
}
