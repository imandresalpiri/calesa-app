// La elección de `scripts/e2e-afectados.mjs` (qué junta y por qué, arriba de ese guion). Pura; se prueba en `e2e-afectados.test.ts`.
import { basename } from 'node:path'

import {
  claveDe,
  dirigidosDe,
  e2eDelCambio,
  esSpec,
  patronDeSoporte,
  soporteAfectado,
  specsQueNombran,
} from '../e2e-dirigidos.mjs'
import { esDocumento } from '../nivel.mjs'
import { clasesDeLoQueSrcNoDeja } from './clases.mjs'
import { claveDeRuta, esDelMarco, grafoInverso, palabras, pantallasQueUsan } from './pantallas.mjs'
import { MIDE_PRESUPUESTO, presupuestosDeLasPantallas } from './presupuestos.mjs'
import { atrapa, esFuenteDeSrc, localizadoresNoExactos, sumarA, textosDelDiff } from './textos.mjs'

import {
  COMUN_AL_ATRAPAR,
  COMUN_AL_NOMBRAR,
  conteoPorClase,
  elegirConTope,
  PUNTOS,
  RUTAS_DE_TODA_PANTALLA,
  TOPE,
} from './puntos.mjs'

export { COMUN_AL_ATRAPAR, COMUN_AL_NOMBRAR, esFuenteDeSrc, PUNTOS, RUTAS_DE_TODA_PANTALLA, TOPE }

const FUERZA = ['inicio', 'palabra', 'parte']
// Los specs del marco: los que lo prueban y los que miden presupuestos en toda pantalla.
const DEL_MARCO = /^(shell|barra-superior|presupuesto)/

/**
 * La elección de los e2e afectados. `archivos`: los tocados; `cambios[archivo]`: `{ agregadas, quitadas }` (líneas del diff);
 * `specs`, `soportes`: los `e2e/<x>.spec.ts` y `e2e/soporte/<x>`; `fuentes`: los archivos de `src/` (para los imports); `leer(a)`:
 * el contenido de hoy, o null. Puro: sin I/O. `ciCorreE2e`: si el CI va a correr el e2e de esta rama (true: los specs que entran sólo por un
 * texto quitado no corren en local; false o null, que no se sabe: corren).
 *
 * @param {{ archivos: string[], cambios?: Record<string, { agregadas: string[], quitadas: string[] }>, specs: string[],
 *   soportes?: string[], fuentes?: string[], leer: (archivo: string) => string | null, tope?: number,
 *   ciCorreE2e?: boolean | null }} opciones
 */
export function e2eAfectados({
  archivos,
  cambios = {},
  specs,
  soportes = [],
  fuentes = [],
  leer,
  tope = TOPE,
  ciCorreE2e = null,
}) {
  const razones = new Map()
  // Los que tienen alguna razón que no es un texto que se fue: a los demás les alcanza con escritorio.
  const conOtraRazon = new Set()
  const sumar = (spec, puntos, razon, porTextoQueSeFue = false) => {
    if (!porTextoQueSeFue) conOtraRazon.add(spec)
    const r = razones.get(spec) ?? { puntos: 0, razones: [] }
    r.puntos += puntos
    r.razones.push(razon)
    razones.set(spec, r)
  }

  // Las pantallas de un archivo de src/: las rutas a las que llega por imports y los specs que las nombran.
  let inverso = null
  const alcances = new Map()
  const specsDeRutas = (rutas) =>
    specs.filter((s) =>
      rutas.some((r) => {
        const clave = claveDeRuta(r)
        return basename(s).startsWith(clave.prefijo) || clave.patron.test(leer(s) ?? '')
      }),
    )
  const alcanceDe = (archivo) => {
    if (!alcances.has(archivo)) {
      inverso ??= grafoInverso(fuentes, leer)
      const usa = pantallasQueUsan(archivo, inverso)
      const todaPantalla = usa.todaPantalla || usa.rutas.length > RUTAS_DE_TODA_PANTALLA
      const deSusRutas = specsDeRutas(usa.rutas)
      const enPantalla = new Set(todaPantalla ? [] : deSusRutas)
      const clave = claveDe(archivo)
      const dirigidos = clave ? specsQueNombran(clave, specs, leer) : []
      for (const s of dirigidos) enPantalla.add(s)
      // Las pantallas que la rama toca de verdad: las rutas a las que llega aunque sean muchas (sólo el marco es toda pantalla).
      const enRutas = new Set([...deSusRutas, ...dirigidos])
      alcances.set(archivo, { ...usa, marco: usa.todaPantalla, todaPantalla, enPantalla, enRutas })
    }
    return alcances.get(archivo)
  }
  // ¿Es el spec de una pantalla que la rama toca? Cuenta cualquier archivo de `src/` del diff, también uno borrado (un texto que se fue
  // de él ya no tiene a quién llevar: su pantalla es la de lo demás que cambió).
  const archivosDeSrc = archivos.filter(esFuenteDeSrc)
  const enPantallaTocada = (spec) =>
    archivosDeSrc.some((a) => {
      return alcanceDe(a).enRutas.has(spec)
    })
  const enSuPantalla = (spec, archivosDelTexto) =>
    [...archivosDelTexto].some((a) => {
      const alcance = alcanceDe(a)
      return alcance.todaPantalla || alcance.enPantalla.has(spec)
    })

  // 1. Los dirigidos.
  const { elegidos, huerfanos } = dirigidosDe(archivos, specs, leer, soportes)
  // Un dirigido pesa más cuanto menos specs trae su archivo: los 4 del chat dicen más que los 120 de cotizaciones y vehículos.
  const porClave = new Map()
  for (const archivo of archivos) {
    const clave = esSpec(archivo) ? null : claveDe(archivo)
    const llega = clave ? specsQueNombran(clave, specs, leer) : []
    const puntos = PUNTOS.dirigido + Math.round(PUNTOS.dirigidoChico / Math.max(1, llega.length))
    for (const spec of llega)
      porClave.set(spec, Math.min(PUNTOS.dirigidoTope, Math.max(porClave.get(spec) ?? 0, puntos)))
  }
  for (const spec of elegidos) {
    // Lo que no llega por una clave llega porque cambió él o un ayudante suyo.
    const puntos =
      archivos.includes(spec) || !porClave.has(spec) ? PUNTOS.cambio : porClave.get(spec)
    sumar(spec, puntos, puntos === PUNTOS.cambio ? 'cambió' : 'dirigido')
  }

  // 2. Los textos. Un texto en un ayudante llega a los specs que lo importan, también a través de otro ayudante.
  const delAyudante = new Map()
  const specsDelAyudante = (ayudante) => {
    if (!delAyudante.has(ayudante)) {
      const cadena = soporteAfectado([ayudante], leer, soportes)
      delAyudante.set(
        ayudante,
        specs.filter((spec) => cadena.some((a) => patronDeSoporte(a)?.test(leer(spec) ?? ''))),
      )
    }
    return delAyudante.get(ayudante)
  }
  const dondeBuscar = [...specs, ...soportes].map((a) => ({ a, texto: leer(a) ?? '' }))
  const llegaA = (archivosQueLoTienen) => [
    ...new Set(archivosQueLoTienen.flatMap((a) => (esSpec(a) ? [a] : specsDelAyudante(a)))),
  ]

  const { agregados, quitados, enMenu } = textosDelDiff(cambios)
  const textos = []
  const ignorados = []
  for (const texto of new Set([...agregados.keys(), ...quitados.keys()])) {
    let llega = llegaA(dondeBuscar.filter((d) => d.texto.includes(texto)).map((d) => d.a))
    if (llega.length === 0) continue
    // Un texto que se fue de la vista (quitado, o pasado al «⋯») no se descarta por común: entran los specs de las pantallas tocadas.
    const sale = !agregados.has(texto) || (enMenu.has(texto) && llega.length > COMUN_AL_NOMBRAR)
    if (llega.length > COMUN_AL_NOMBRAR) {
      if (!sale) {
        ignorados.push({ texto, como: 'nombra', specs: llega.length })
        continue
      }
      const deAca = llega.filter(enPantallaTocada)
      if (deAca.length < llega.length)
        ignorados.push({ texto, como: 'quitado', specs: llega.length - deAca.length })
      llega = deAca
      if (llega.length === 0) continue
    }
    const se = !sale ? 'nombra' : agregados.has(texto) ? 'movido' : 'quitado'
    const de = new Set([...(agregados.get(texto) ?? []), ...(quitados.get(texto) ?? [])])
    textos.push({ texto, como: se, specs: llega, archivos: de })
  }
  const porLocalizador = new Map()
  for (const { a, texto } of dondeBuscar)
    for (const loc of localizadoresNoExactos(texto)) sumarA(porLocalizador, loc, a)
  for (const [loc, donde] of porLocalizador) {
    const candidatos = [...agregados.keys()]
      .map((t) => ({ t, fuerza: atrapa(t, loc) }))
      .filter((c) => c.fuerza !== null)
      .sort((a, b) => FUERZA.indexOf(a.fuerza) - FUERZA.indexOf(b.fuerza))
    const mejor = candidatos[0]
    if (!mejor) continue
    const llega = llegaA([...donde])
    const texto = `${mejor.t} ⊇ ${loc}`
    if (llega.length > COMUN_AL_ATRAPAR)
      ignorados.push({ texto, como: 'atrapa', specs: llega.length })
    else textos.push({ texto, como: mejor.fuerza, specs: llega, archivos: agregados.get(mejor.t) })
  }
  // Los specs que entran antes del tope, por regla: un texto que se fue de la vista de su pantalla, o el presupuesto de una pantalla tocada.
  const porTexto = new Set()
  const porPresupuesto = new Set()
  for (const t of textos) {
    for (const spec of t.specs) {
      const aca = enSuPantalla(spec, t.archivos)
      const puntos = aca ? PUNTOS[t.como] : PUNTOS.otraPantalla
      sumar(spec, puntos, `${t.como} «${t.texto}»`, t.como === 'quitado')
      if ((t.como === 'quitado' || t.como === 'movido') && enPantallaTocada(spec))
        porTexto.add(spec)
    }
  }

  // 2b. Las clases que `src/` no deja ver (T654): URLs quitadas, migraciones y listas exactas.
  const clases = clasesDeLoQueSrcNoDeja({
    archivos,
    cambios,
    specs,
    fuentes,
    leer,
    dondeBuscar,
    llegaA,
    agregados,
    comun: COMUN_AL_ATRAPAR,
    enPantallaTocada,
    alcanceDe,
  })
  // De cada spec cuenta entera su clase más fuerte y una décima de las otras: dos pruebas flojas no valen más que una fuerte.
  for (const [spec, hechas] of clases.porClase) {
    const [fuerte, ...otras] = Object.values(hechas).sort((a, b) => b.puntos - a.puntos)
    if (fuerte) sumar(spec, fuerte.puntos, fuerte.razon)
    for (const { puntos, razon } of otras) sumar(spec, Math.round(puntos / 10), razon)
  }

  // 3. Las pantallas de un compartido o de lo que no nombra ningún spec.
  const pantallas = []
  const buscarPantallas = [
    ...new Set(
      archivos.filter(
        (a) =>
          esFuenteDeSrc(a) &&
          (a.startsWith('src/shared/') || esDelMarco(a) || huerfanos.includes(a)),
      ),
    ),
  ]
  // Una vez por spec, con la razón más fuerte: cinco archivos del marco no son cinco razones.
  const porPantalla = new Map()
  for (const archivo of buscarPantallas) {
    const { rutas, todaPantalla, marco, enPantalla } = alcanceDe(archivo)
    const mide = (s) => MIDE_PRESUPUESTO.test(leer(s) ?? '')
    const llega = todaPantalla
      ? specs.filter((s) => DEL_MARCO.test(basename(s)) || mide(s))
      : [...enPantalla]
    pantallas.push({ archivo, rutas, todaPantalla, specs: llega.length })
    const razon = todaPantalla ? 'toda pantalla' : `pantalla de ${archivo}`
    for (const spec of llega) {
      const puntos = !marco ? PUNTOS.pantalla : mide(spec) ? PUNTOS.presupuestos : PUNTOS.marco
      if ((porPantalla.get(spec)?.puntos ?? 0) < puntos) porPantalla.set(spec, { puntos, razon })
    }
  }
  for (const [spec, { puntos, razon }] of porPantalla) sumar(spec, puntos, razon)

  // 4. El presupuesto de cada pantalla tocada: entra siempre, sin contar para el tope.
  const presupuestos = presupuestosDeLasPantallas({
    specs,
    leer,
    archivosDeSrc,
    alcanceDe,
  })
  for (const { spec, razon } of presupuestos) {
    sumar(spec, 0, `presupuesto de ${razon}`)
    porPresupuesto.add(spec)
  }

  // El orden: puntos y las palabras que el nombre del spec comparte con lo tocado.
  const lugares = [
    ...archivos.filter(
      (a) =>
        (a.startsWith('src/') && !esDocumento(a)) ||
        clases.migraciones.some((m) => m.archivo === a),
    ),
    ...[...alcances.values()].flatMap((a) => (a.todaPantalla ? [] : a.app)),
  ]
  const tocadas = new Set(lugares.flatMap(palabras))
  for (const [spec, r] of razones) {
    const comunes = palabras(basename(spec, '.spec.ts')).filter((p) => tocadas.has(p)).length
    r.puntos += comunes * PUNTOS.palabraDelNombre
  }
  // Los que entran sólo por un texto que se fue y el CI corre de todos modos: no se corren en local.
  const delCI =
    ciCorreE2e === true ? [...razones.keys()].filter((s) => !conOtraRazon.has(s)).sort() : []
  const delCISet = new Set(delCI)
  const ordenados = [...razones.entries()]
    .filter(([spec]) => !delCISet.has(spec))
    .sort(([a, ra], [b, rb]) => rb.puntos - ra.puntos || a.localeCompare(b))
    .map(([spec]) => spec)
  const { dePresupuesto, deTexto, deClases, delResto, elegidosFinal } = elegirConTope({
    ordenados,
    porTexto,
    porPresupuesto,
    porClase: clases.porClase,
    tope,
  })
  const ci = e2eDelCambio(archivos, specs, leer, soportes)
  // Sin interfaz todo corre ya sólo en escritorio: nada que apartar.
  const soloEscritorio = ci.interfaz
    ? [...elegidosFinal].filter((s) => !conOtraRazon.has(s)).sort()
    : []
  return {
    specs: [...elegidosFinal].sort(),
    soloEscritorio,
    fuera: ordenados.filter((s) => !elegidosFinal.has(s)),
    porRegla: { texto: deTexto.length, presupuesto: dePresupuesto.length, puntos: delResto.length },
    reservadas: deClases.length,
    presupuestos,
    razones: Object.fromEntries([...razones].map(([s, r]) => [s, r.razones])),
    delCI,
    dirigidos: [...elegidos].sort(),
    textos: textos.map(({ texto, como, specs: s }) => ({ texto, como, specs: s })),
    ignorados,
    pantallas,
    urls: clases.urls,
    migraciones: clases.migraciones.map(
      ({ archivo, nombres, delNombre, delModulo, sinNombres }) => ({
        archivo,
        nombres,
        delNombre,
        delModulo,
        sinNombres,
      }),
    ),
    sinNombres: clases.sinNombres,
    delDb: clases.delDb,
    listas: clases.listas,
    semillas: clases.semillas,
    defectos: clases.defectos,
    porClase: conteoPorClase(elegidosFinal, clases.porClase),
    huerfanos,
    interfaz: ci.interfaz,
    ci: { modo: ci.modo, motivo: ci.motivo },
  }
}
