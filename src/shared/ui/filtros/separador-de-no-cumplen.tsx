// La línea que separa a los que cumplen del resto en una lista que ordena por sus filtros (`?modo=ordenar`): texto de verdad, que el lector de pantalla encuentra
// entre las dos partes. `<SeparadorEnTabla>` va entre las filas de un `<tbody>` (el texto queda pegado a la izquierda al desplazar la tabla de costado);
// `<SeparadorEnLista>`, entre los `<li>` de las tarjetas, del ancho de la lista; `<SeparadorEntreListas>`, entre dos `<ul>` (una rejilla `auto-rows-fr` le daría a una
// línea el alto de una tarjeta).
const TEXTO = 'No cumplen los filtros'

const LINEA =
  'flex items-center gap-3 py-1 text-(length:--text-sm) font-semibold text-(--color-ink-soft) after:h-px after:flex-1 after:bg-(--color-line-strong)'

export function SeparadorEnTabla({ columnas }: { columnas: number }) {
  return (
    <tr data-separador="no-cumplen" className="border-b bg-(--color-paper-dim)">
      <td colSpan={columnas} className="py-2 text-left">
        <span className="sticky left-0 inline-block px-3 text-(length:--text-sm) font-semibold text-(--color-ink-soft)">
          {TEXTO}
        </span>
      </td>
    </tr>
  )
}

export function SeparadorEnLista() {
  return (
    <li data-separador="no-cumplen" className={`col-span-full ${LINEA}`}>
      {TEXTO}
    </li>
  )
}

export function SeparadorEntreListas() {
  return (
    <p data-separador="no-cumplen" className={LINEA}>
      {TEXTO}
    </p>
  )
}
