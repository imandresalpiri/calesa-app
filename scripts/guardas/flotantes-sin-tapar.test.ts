import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { flotantesSinTapar } from './flotantes-sin-tapar'

// Nada flotante abajo tapa el chat, y nada pegajoso arriba queda debajo de la barra superior (`docs/UX.md` ›
// «Flotantes y pegajosos»). Una excepción es un archivo con su motivo; una que ya no se necesita falla («excepción sin uso»). Dentro de un
// modal o un drawer no hay barra ni flotantes: ahí va la excepción.
const CON_MOTIVO: Record<string, string> = {
  'src/app/(app)/_shell/flotantes.tsx': 'es el lugar de los flotantes: de ahí salen las medidas',
  'src/app/(app)/_shell/marco.tsx': 'es la barra superior misma, pegada al borde de arriba',
  'src/app/(app)/_shell/lateral-plegable.tsx':
    'el menú lateral ocupa toda la altura, a la izquierda',
  'src/modules/chat/features/widget/components/panel-del-widget.tsx':
    'el panel del chat se ancla sobre su propia burbuja, que es uno de los flotantes',
  'src/shared/ui/diferido.tsx':
    'el aviso de una carga que falló va por encima de todo y dura un instante (`z-[60]`)',
  'src/shared/ui/sheet.tsx':
    'el drawer: tapa la pantalla con su propio fondo, por encima de los flotantes',
  'src/shared/ui/pie-del-panel.tsx': 'el pie de un drawer o modal, no de la página',
  'src/modules/leads/features/cartera/components/panel-de-cartera.tsx':
    'el pie de un drawer (`PieConSalida`)',
  'src/modules/vehiculos/features/vitrina/components/formulario-de-vitrina.tsx':
    'el pie de un drawer o modal (`PieConSalida`)',
  'src/modules/repuestos/features/items/components/pie-del-alta.tsx':
    'el pie de un drawer (`PieConSalida`)',
  'src/modules/empresa/features/tipos-cambio/components/popover-de-la-barra/compartir/panel-de-compartir.tsx':
    'el pie de un popover',
  'src/modules/equipo/features/roles/components/tabla-de-roles.tsx':
    'la tarjeta de la matriz se desplaza sola (`max-h`): lo pegado va a su borde de arriba, y la tarjeta ya queda bajo la barra superior (`max-h` con `--topbar`)',
  'src/modules/equipo/features/roles/components/grupo-matriz.tsx':
    'el título del módulo se pega bajo la fila de los roles, dentro de la tarjeta que se desplaza',
  'src/modules/cotizaciones/features/hoja/components/tabla-de-la-ayuda.tsx':
    'la cabecera se pega al borde de arriba de su propia caja (`max-h-[60dvh]`), que se desplaza',
  'src/modules/repuestos/features/cotizador/components/ayuda/panel-de-ayuda.tsx':
    'la línea «Se pone en» se pega al borde de arriba de su caja, que se desplaza: el `<aside>` de la ayuda al cotizar (ya bajo la barra superior) o el cuerpo de su drawer',
  'src/modules/leads/features/seguimientos/components/campo-de-todos.tsx':
    'el campo de «Ver todos» se pega al borde de arriba del cuerpo de su drawer, que se desplaza: ahí no hay barra superior',
}

const RAIZ = process.cwd()

function* archivos(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name)
    if (e.isDirectory()) yield* archivos(ruta)
    else if (/\.tsx?$/.test(e.name) && !/\.(test|spec)\./.test(e.name)) yield ruta
  }
}

const relativo = (ruta: string) => relative(RAIZ, ruta).replaceAll('\\', '/')

describe('flotantes sin tapar: el detector', () => {
  it('una barra pegada abajo sin dejar libre lo flotante falla', () => {
    expect(flotantesSinTapar(`<div className="sticky bottom-0 z-10 bg-white" />`)).toHaveLength(1)
    expect(flotantesSinTapar(`<div className="md:sticky md:-bottom-4" />`)).toHaveLength(1)
    expect(
      flotantesSinTapar(`<div className="in-[[x=y]]:sticky in-[[x=y]]:bottom-0" />`),
    ).toHaveLength(1)
  })

  it('un fixed abajo sin dejar libre lo flotante falla', () => {
    expect(flotantesSinTapar(`<div className="fixed inset-x-4 bottom-4" />`)).toHaveLength(1)
  })

  it('con deja-libre-lo-flotante o la variable pasa', () => {
    expect(flotantesSinTapar(`<div className="deja-libre-lo-flotante sticky bottom-0" />`)).toEqual(
      [],
    )
    expect(
      flotantesSinTapar(
        `<div className="in-[[x=y]]:deja-libre-lo-flotante-por-dentro sticky bottom-2" />`,
      ),
    ).toEqual([])
    expect(
      flotantesSinTapar(
        `<div className="fixed bottom-4 right-[var(--reserva-flotante-derecha)]" />`,
      ),
    ).toEqual([])
  })

  it('un sticky arriba que no cuenta la barra superior falla', () => {
    expect(flotantesSinTapar(`<th className="sticky top-0 z-10" />`)).toHaveLength(1)
    expect(flotantesSinTapar(`<aside className="md:sticky md:top-4" />`)).toHaveLength(1)
    expect(
      flotantesSinTapar(`<aside className="sticky top-14 max-h-[calc(100dvh-3.5rem)]" />`),
    ).toHaveLength(1)
  })

  it('un sticky arriba bajo la barra superior pasa', () => {
    expect(flotantesSinTapar(`<th className="sticky top-(--alto-de-la-barra) z-10" />`)).toEqual([])
    expect(flotantesSinTapar(`<th className="sticky top-(--topbar) z-10" />`)).toEqual([])
    expect(
      flotantesSinTapar(
        `<aside className="md:sticky md:top-[calc(var(--alto-de-la-barra)+1rem)]" />`,
      ),
    ).toEqual([])
  })

  it('lo que no es una barra pegada no cuenta', () => {
    expect(flotantesSinTapar(`<div className="sticky left-0 z-10" />`)).toEqual([])
    expect(flotantesSinTapar(`<div className="field-sizing-fixed bottom-2" />`)).toEqual([])
    expect(flotantesSinTapar(`<div className="absolute bottom-0" />`)).toEqual([])
    expect(
      flotantesSinTapar(`<div className="data-[side=bottom]:inset-x-0 fixed top-0" />`),
    ).toEqual([])
  })
})

describe('flotantes sin tapar: el árbol', () => {
  const hallazgos = [...archivos(join(RAIZ, 'src'))].map((ruta) => ({
    archivo: relativo(ruta),
    halladas: flotantesSinTapar(readFileSync(ruta, 'utf8')),
  }))

  it('ninguna barra de la app queda debajo de lo flotante ni de la barra superior, salvo las que figuran con su motivo', () => {
    const sueltas = hallazgos
      .filter((h) => !(h.archivo in CON_MOTIVO))
      .flatMap((h) => h.halladas.map((x) => `${h.archivo}:${String(x.linea)} — ${x.motivo}`))
    expect(sueltas).toEqual([])
  })

  it('toda excepción se usa: la que ya no coincide con nada se saca', () => {
    const sinUso = Object.keys(CON_MOTIVO).filter(
      (archivo) => (hallazgos.find((h) => h.archivo === archivo)?.halladas.length ?? 0) === 0,
    )
    expect(sinUso).toEqual([])
  })
})
