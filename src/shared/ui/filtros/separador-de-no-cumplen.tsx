// La línea que separa a los que cumplen del resto en una lista que ordena por sus filtros (`?modo=ordenar`): texto de verdad, que el lector de pantalla encuentra
// entre las dos partes. `<SeparadorEnTabla>` va entre las filas de un `<tbody>` (el texto queda pegado a la izquierda al desplazar la tabla de costado);
// `<SeparadorEnLista>`, entre los `<li>` de las tarjetas, del ancho de la lista.
const TEXTO = 'No cumplen los filtros'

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
    <li
      data-separador="no-cumplen"
      className="col-span-full flex items-center gap-3 py-1 text-(length:--text-sm) font-semibold text-(--color-ink-soft) after:h-px after:flex-1 after:bg-(--color-line-strong)"
    >
      {TEXTO}
    </li>
  )
}
