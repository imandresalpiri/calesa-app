// Detector de la guarda «sin acordeones» (`sin-acordeones.test.ts`): recibe el texto de un archivo `.tsx` y devuelve dónde plega contenido.
// Sólo lee texto; la lista de excepciones y el recorrido de `src/` viven en el test.

export type Hallazgo = { linea: number; motivo: string }

const REGLAS: { motivo: string; patron: RegExp }[] = [
  {
    motivo: 'importa una primitiva de acordeón o de plegado (Accordion, Collapsible)',
    patron:
      /^\s*import\b[^;]*?(\b(Accordion|Collapsible)\w*\b|react-accordion|react-collapsible|ui\/(accordion|collapsible))/,
  },
  { motivo: '`<details>` o `<summary>` en el JSX', patron: /<(details|summary)[\s>]/ },
  { motivo: '`<Bloque>` con `plegado`', patron: /<Bloque\b[^>]*\bplegado\b/ },
  { motivo: '`defaultOpen` sobre una sección', patron: /\bdefaultOpen\b/ },
]

// El código, sin los comentarios de línea.
function sinComentarios(texto: string): string[] {
  return texto.split('\n').map((l) => (/^\s*(\/\/|\*|\{?\/\*)/.test(l) ? '' : l))
}

// Un botón que muestra u oculta contenido en el lugar: `aria-expanded` con el estado local que el clic alterna. No cuentan los combos
// (`role="combobox"`), los que abren un menú o un popover (`aria-haspopup`) ni los que abren un panel por URL (no usan `useState`).
function plegaEnElLugar(lineas: string[]): number | null {
  const texto = lineas.join('\n')
  if (/role="combobox"|aria-haspopup/.test(texto)) return null
  if (!/useState\(/.test(texto)) return null
  if (!/set\w+\(\s*(\(\s*\w+\s*\)\s*=>\s*!\w+|!\w+)\s*\)/.test(texto)) return null
  const i = lineas.findIndex((l) => /aria-expanded=\{/.test(l))
  return i === -1 ? null : i + 1
}

export function acordeonesEn(texto: string): Hallazgo[] {
  const lineas = sinComentarios(texto)
  const hallazgos: Hallazgo[] = []
  lineas.forEach((l, i) => {
    for (const { motivo, patron } of REGLAS) {
      if (patron.test(l)) hallazgos.push({ linea: i + 1, motivo })
    }
  })
  const plegable = plegaEnElLugar(lineas)
  if (plegable !== null) {
    hallazgos.push({
      linea: plegable,
      motivo: 'un botón `aria-expanded` muestra u oculta contenido en el lugar',
    })
  }
  return hallazgos
}
