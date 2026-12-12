import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'
import { ciCorreElE2e, resumen } from './e2e-afectados.mjs'
import { planDeCorrida } from './e2e-afectados/repeticion.mjs'

// Lo que cayó en el CI de la tanda del 2026-11-25 y no en local (T525, #552): «Subir», «Bajar» y «Editar» pasaron al «⋯» y
// `e2e-afectados` los descartó por comunes. Un texto que la rama quita, o pasa al «⋯», no se descarta nunca: entran los specs de las
// pantallas que la rama toca que lo nombran (los de otras pantallas, no).
const COMUNES = 20 // más de COMUN_AL_NOMBRAR, de pantallas que la rama no toca
const LISTA = 'src/shared/ui/lista-de-catalogo/lista-de-catalogo.tsx'
const ORDEN = 'src/shared/ui/lista-de-catalogo/acciones-de-orden.ts'
const TARJETA = 'src/shared/ui/tarjetas-de-ajustes/tarjeta-editable.tsx'
const BOTON = 'src/shared/ui/tarjetas-de-ajustes/boton-de-la-tarjeta.tsx'
const FLUJOS = 'e2e/configuracion-flujos-documentos.spec.ts'
const TARJETAS = 'e2e/empresa-tarjetas.spec.ts'

const deOtraPantalla = () =>
  Object.fromEntries(
    Array.from({ length: COMUNES }, (_, i) => [
      `e2e/agenda-${String(i)}.spec.ts`,
      [
        "await page.goto('/agenda')",
        "await page.getByRole('button', { name: 'Subir' }).click()",
        "await page.getByRole('button', { name: 'Editar', exact: true }).click()",
      ].join('\n'),
    ]),
  )

const elegirTras525 = () =>
  elegir({
    archivos: [LISTA, ORDEN, TARJETA, BOTON],
    cambios: {
      [ORDEN]: {
        agregadas: ["      etiqueta: 'Subir',", "      etiqueta: 'Bajar',"],
        quitadas: [],
      },
      [LISTA]: { agregadas: [], quitadas: ['<BotonesDeOrden prefijo={prefijo} />'] },
      [BOTON]: { agregadas: [], quitadas: ['<Button etiqueta="Editar" />'] },
    },
    specs: {
      ...deOtraPantalla(),
      [FLUJOS]: [
        "await page.goto('/configuracion/flujos')",
        "await page.getByRole('button', { name: 'Subir' }).click()",
      ].join('\n'),
      [TARJETAS]: [
        "await page.goto('/configuracion/empresa')",
        "await page.getByRole('button', { name: 'Editar', exact: true }).click()",
      ].join('\n'),
    },
    fuentes: {
      [ORDEN]: 'export function accionesConOrden() {}',
      [LISTA]: "import { accionesConOrden } from './acciones-de-orden'",
      [TARJETA]: 'export function TarjetaEditable() {}',
      'src/app/(app)/configuracion/flujos/page.tsx':
        "import { x } from '@/shared/ui/lista-de-catalogo/lista-de-catalogo'",
      'src/app/(app)/configuracion/empresa/page.tsx':
        "import { x } from '@/shared/ui/tarjetas-de-ajustes/tarjeta-editable'",
    },
    tope: 1,
  })

describe('e2e-afectados › lo que la rama quita de la vista (T525)', () => {
  it('un texto que pasó al «⋯» o se quitó entra aunque lo nombren cientos de specs, si son de las pantallas tocadas', () => {
    const r = elegirTras525()
    expect(r.specs).toContain(FLUJOS)
    expect(r.specs).toContain(TARJETAS)
    expect(r.textos).toContainEqual(expect.objectContaining({ texto: 'Subir', como: 'movido' }))
    expect(r.textos).toContainEqual(
      expect.objectContaining({ texto: 'Editar', como: 'quitado', specs: [TARJETAS] }),
    )
  })

  it('los de pantallas que la rama no toca no entran, y se dice cuántos quedaron fuera', () => {
    const r = elegirTras525()
    expect(r.specs.filter((s) => s.startsWith('e2e/agenda-'))).toEqual([])
    expect(r.ignorados).toContainEqual({ texto: 'Editar', como: 'quitado', specs: COMUNES })
    expect(r.ignorados).toContainEqual({ texto: 'Subir', como: 'quitado', specs: COMUNES })
  })

  it('entran antes del tope: la lista pasa de él y dice cuántos entraron por cada regla', () => {
    const r = elegirTras525()
    expect(r.specs).toHaveLength(2)
    expect(r.porRegla).toEqual({ texto: 2, presupuesto: 0, puntos: 0 })
  })

  it('un texto común que la rama agrega (y no es una línea del «⋯») sigue ignorándose', () => {
    const r = elegir({
      archivos: [LISTA],
      cambios: { [LISTA]: { agregadas: ['  <Button>Subir</Button>'], quitadas: [] } },
      specs: { ...deOtraPantalla(), [FLUJOS]: "await page.getByText('Subir')" },
      fuentes: { [LISTA]: 'export function Lista() {}' },
    })
    expect(r.textos).toEqual([])
    expect(r.ignorados).toContainEqual({ texto: 'Subir', como: 'nombra', specs: COMUNES + 1 })
  })

  it('una rama sin pantallas (sólo scripts/) no trae textos ni presupuestos', () => {
    const r = elegir({
      archivos: ['scripts/flujo/publicar.sh'],
      specs: {
        'e2e/cotizar-hoja-200.spec.ts':
          "await page.goto('/cotizaciones/nuevo')\nq.querySelectorAll('*').length",
      },
    })
    expect(r.specs).toEqual([])
    expect(r.porRegla).toEqual({ texto: 0, presupuesto: 0, puntos: 0 })
  })
})

// Lo que entra sólo por un texto que se fue falla igual en escritorio que en movil: corre sólo en escritorio (T913).
const PANEL = 'src/shared/ui/panel/panel.tsx'
const PAGINA = 'src/app/(app)/agenda/page.tsx'
const SOLO_EL_TEXTO = 'e2e/vehiculos-ficha.spec.ts'
const Y_PRESUPUESTO = 'e2e/vehiculos-nodos.spec.ts'
const Y_PANTALLA = 'e2e/agenda-compartir.spec.ts'
const clic = "await page.getByRole('button', { name: 'Compartir', exact: true }).click()"

const elegirTrasQuitar = (archivos = [PANEL]) =>
  elegir({
    archivos,
    cambios: { [PANEL]: { agregadas: [], quitadas: ['<Button>Compartir</Button>'] } },
    specs: {
      [SOLO_EL_TEXTO]: `await page.goto('/vehiculos')\n${clic}`,
      [Y_PRESUPUESTO]: `await page.goto('/agenda')\n${clic}\nq.querySelectorAll('*').length`,
      [Y_PANTALLA]: `await page.goto('/agenda')\n${clic}`,
    },
    fuentes: {
      [PANEL]: 'export function Panel() {}',
      [PAGINA]: "import { Panel } from '@/shared/ui/panel/panel'",
    },
  })

describe('e2e-afectados › lo que entra sólo por un texto que se fue, sólo en escritorio', () => {
  it('va sin movil; el que además entra por un presupuesto o por su pantalla corre en los dos', () => {
    const r = elegirTrasQuitar()
    expect(r.interfaz).toBe(true)
    expect(r.soloEscritorio).toEqual([SOLO_EL_TEXTO])
    const plan = planDeCorrida(r.specs, [], r.soloEscritorio)
    expect(plan.resto).toEqual([Y_PANTALLA, Y_PRESUPUESTO])
    expect(plan.soloEscritorio).toEqual([SOLO_EL_TEXTO])
    const salida = resumen(r, 'abcdef1234567', 40, plan).join('\n')
    expect(salida).toContain('sólo en escritorio, por un texto que se fue: 1 specs')
    expect(salida).toContain(
      `pnpm test:e2e ${Y_PANTALLA} ${Y_PRESUPUESTO} --project escritorio --project movil`,
    )
    expect(salida).toContain(`pnpm test:e2e ${SOLO_EL_TEXTO} --project escritorio`)
  })

  it('uno que además la rama agrega o cambia se repite y cuenta una sola vez', () => {
    const r = elegirTrasQuitar()
    const plan = planDeCorrida(r.specs, [SOLO_EL_TEXTO], r.soloEscritorio)
    expect(plan.repetir).toEqual([SOLO_EL_TEXTO])
    expect(plan.soloEscritorio).toEqual([])
  })

  it('el que cambió él mismo corre en los dos', () => {
    expect(elegirTrasQuitar([PANEL, SOLO_EL_TEXTO]).soloEscritorio).toEqual([])
  })

  it('una rama sin interfaz no aparta nada: ya es sólo escritorio', () => {
    const r = elegir({
      archivos: ['src/shared/lib/textos.ts'],
      cambios: {
        'src/shared/lib/textos.ts': { agregadas: [], quitadas: ["const t = 'Compartir'"] },
      },
      specs: { [SOLO_EL_TEXTO]: clic },
    })
    expect(r.specs).toEqual([SOLO_EL_TEXTO])
    expect(r.interfaz).toBe(false)
    expect(r.soloEscritorio).toEqual([])
  })

  it('sin ningún texto quitado no aparta nada ni lo dice', () => {
    const r = elegir({
      archivos: [PANEL],
      cambios: { [PANEL]: { agregadas: ['<Button>Compartir</Button>'], quitadas: [] } },
      specs: { [SOLO_EL_TEXTO]: clic },
    })
    expect(r.soloEscritorio).toEqual([])
    const plan = planDeCorrida(r.specs, [], r.soloEscritorio)
    expect(resumen(r, 'abcdef1234567', 40, plan).join('\n')).not.toContain('sólo en escritorio')
  })
})

// Si el CI corre el e2e de la rama, lo que entra sólo por un texto que se fue no corre en local (T952).
describe('e2e-afectados › lo que el CI corre igual', () => {
  const elegirCon = (ciCorreE2e: boolean | null, archivos = [PANEL], extra = {}) =>
    elegir({
      archivos,
      cambios: { [PANEL]: { agregadas: [], quitadas: ['<Button>Compartir</Button>'] } },
      specs: {
        [SOLO_EL_TEXTO]: `await page.goto('/vehiculos')\n${clic}`,
        [Y_PRESUPUESTO]: `await page.goto('/agenda')\n${clic}\nq.querySelectorAll('*').length`,
        ...extra,
      },
      fuentes: {
        [PANEL]: 'export function Panel() {}',
        [PAGINA]: "import { Panel } from '@/shared/ui/panel/panel'",
      },
      ciCorreE2e,
    })

  it('con el e2e del CI, el que entra sólo por el texto quitado no corre y se cuenta', () => {
    const r = elegirCon(true)
    expect(r.specs).toEqual([Y_PRESUPUESTO])
    expect(r.delCI).toEqual([SOLO_EL_TEXTO])
    const plan = planDeCorrida(r.specs, [], r.soloEscritorio)
    expect(resumen(r, 'abcdef1234567', 40, plan).join('\n')).toContain(
      'los corre el CI, por un texto que se fue: 1 specs',
    )
  })

  it('sin código en la rama (el CI no corre e2e), corre como antes', () => {
    const r = elegirCon(false)
    expect(r.specs).toContain(SOLO_EL_TEXTO)
    expect(r.delCI).toEqual([])
  })

  it('el que entra por un texto y por otra razón corre', () => {
    expect(elegirCon(true).specs).toContain(Y_PRESUPUESTO)
  })

  it('el spec que la rama cambia corre aunque su texto se haya quitado', () => {
    const r = elegirCon(true, [PANEL, SOLO_EL_TEXTO])
    expect(r.specs).toContain(SOLO_EL_TEXTO)
    expect(r.delCI).toEqual([])
  })

  it('si ci-cambios.sh falla, corre como antes y lo dice', () => {
    expect(
      ciCorreElE2e('abc', () => {
        throw new Error('falló')
      }),
    ).toBeNull()
    expect(ciCorreElE2e('abc', () => 'pesado=true\ne2e=true\n')).toBe(true)
    expect(ciCorreElE2e('abc', () => 'pesado=false\ne2e=false\n')).toBe(false)
    const r = { ...elegirCon(null), ciFallo: true }
    expect(r.specs).toContain(SOLO_EL_TEXTO)
    const plan = planDeCorrida(r.specs, [], r.soloEscritorio)
    expect(resumen(r, 'abcdef1234567', 40, plan).join('\n')).toContain('ci-cambios.sh falló')
  })
})
