'use client'

import { BracesIcon, ChevronDownIcon } from 'lucide-react'
import { cn } from 'cn'
import { useState, type RefObject } from 'react'
import { Button } from '../button'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '../command'
import { Popover, PopoverContent, PopoverTrigger } from '../popover'
import { buscarDatos, DATOS_POR_PAGINA } from './buscar-datos'
import type { VariableDelEditor } from './tipos'

type Props = {
  datos: readonly VariableDelEditor[]
  // Lo que se eligió: su clave (sin llaves).
  alElegir: (clave: string) => void
  deshabilitado?: boolean
  // Lo que dice el disparador (y el nombre del campo de búsqueda).
  etiqueta?: string
  // A dónde vuelve el foco al cerrar (el campo de texto donde se inserta); sin él, al disparador.
  focoAlCerrar?: RefObject<HTMLElement | null>
  // `chico`: un botón con borde, para junto a un campo; `fila`: una fila a todo el ancho, para una lista de «Agregar».
  variante?: 'chico' | 'fila'
}

const VER_MAS = '__ver_mas__'
const RENGLON = 'min-h-11 md:min-h-8'

// La lista que flota: el campo de búsqueda, los datos agrupados (de a `DATOS_POR_PAGINA`, con «Ver más» como un renglón más, así el teclado
// llega) y «Sin datos que coincidan». Busca con cmdk apagado (`shouldFilter={false}`): filtra `buscarDatos()`, que es puro.
function ListaDeDatos({
  datos,
  etiqueta,
  alElegir,
}: Pick<Props, 'datos' | 'alElegir'> & { etiqueta: string }) {
  const [consulta, setConsulta] = useState('')
  const [tope, setTope] = useState(DATOS_POR_PAGINA)
  const { grupos, hayMas } = buscarDatos(datos, consulta, tope)
  return (
    <Command shouldFilter={false} label={etiqueta}>
      <CommandInput
        autoFocus
        value={consulta}
        placeholder="Buscar un dato"
        aria-label={etiqueta}
        onValueChange={(nueva) => {
          setConsulta(nueva)
          setTope(DATOS_POR_PAGINA)
        }}
      />
      <CommandList>
        {grupos.length === 0 ? (
          <p role="status" className="py-6 text-center text-(length:--text-sm)">
            Sin datos que coincidan
          </p>
        ) : null}
        {grupos.map((grupo) => (
          <CommandGroup key={grupo.titulo} heading={grupo.titulo === '' ? undefined : grupo.titulo}>
            {grupo.datos.map((dato) => (
              <CommandItem
                key={dato.clave}
                value={dato.clave}
                className={RENGLON}
                onSelect={() => {
                  alElegir(dato.clave)
                }}
              >
                <span className="min-w-0 flex-1 truncate">{dato.etiqueta}</span>
                <code className="shrink-0 font-mono text-(length:--text-xs) text-(--color-ink-faint)">
                  {`{${dato.clave}}`}
                </code>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        {hayMas ? (
          <CommandGroup>
            <CommandItem
              value={VER_MAS}
              className={RENGLON}
              onSelect={() => {
                setTope((antes) => antes + DATOS_POR_PAGINA)
              }}
            >
              <span className="text-(--color-ink-soft)">Ver más</span>
            </CommandItem>
          </CommandGroup>
        ) : null}
      </CommandList>
    </Command>
  )
}

// Elegir un dato entre muchos sin dibujarlos todos: un botón que abre una lista con búsqueda (combobox: flechas, Enter, Esc). `onPointerDown` no
// le quita el foco al campo de texto (la selección se queda donde estaba, también en el celular). La lista se dibuja sólo abierta.
export function BuscadorDeDatos({
  datos,
  alElegir,
  deshabilitado = false,
  etiqueta = 'Insertar un dato',
  focoAlCerrar,
  variante = 'chico',
}: Props) {
  const [abierto, setAbierto] = useState(false)
  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger
        disabled={deshabilitado}
        render={
          <Button
            type="button"
            variant={variante === 'fila' ? 'ghost' : 'outline'}
            aria-haspopup="listbox"
            className={cn(
              'h-auto gap-1.5',
              variante === 'fila'
                ? 'min-h-8 w-full min-w-0 justify-start gap-2 px-2 py-1 font-normal'
                : 'min-h-[44px] px-2.5 text-(length:--text-xs) md:min-h-7',
            )}
            onPointerDown={(evento) => {
              evento.preventDefault()
            }}
          />
        }
      >
        <BracesIcon
          aria-hidden
          className={variante === 'fila' ? 'text-(--color-ink-soft)' : 'size-3.5'}
        />
        <span className={variante === 'fila' ? 'min-w-0 flex-1 truncate text-left' : undefined}>
          {etiqueta}
        </span>
        <ChevronDownIcon aria-hidden className="size-3.5 opacity-60" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-72 max-w-[calc(100vw-1rem)] p-0"
        finalFocus={focoAlCerrar}
      >
        <ListaDeDatos
          datos={datos}
          etiqueta={etiqueta}
          alElegir={(clave) => {
            alElegir(clave)
            setAbierto(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
