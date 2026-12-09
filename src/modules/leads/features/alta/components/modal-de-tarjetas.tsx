'use client'

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Modal } from '@/shared/ui/modal'

// Lo que el formulario le dice al marco: qué cierra Esc (la ✕ y «Cancelar»: preguntar si hay algo escrito) y adónde va el foco al abrir.
type Ajustes = { alCerrar: () => void; campoActivo: () => HTMLElement | null }

type Marco = {
  // Los dos lugares del modal donde se dibuja lo de adentro: el cuerpo y el pie. Nulos mientras el modal está cerrado.
  cuerpo: HTMLElement | null
  pie: HTMLElement | null
  pedirPie: (conPie: boolean) => void
  bloquear: (bloqueado: boolean) => void
  registrar: (ajustes: Ajustes | null) => void
  pasarAOtroPanel: () => void
}

const ContextoDelMarco = createContext<Marco | null>(null)

type Props = {
  abierto: boolean
  titulo: string
  descripcion?: string
  // Esc y la ✕ mientras no hay formulario (con él, lo decide el formulario).
  alCerrar: () => void
  focoAlCerrar: ComponentProps<typeof Modal>['focoAlCerrar']
  // Se cierra porque se abre otra cosa que toma el foco: `focoAlCerrar` no lo devuelve.
  pasarAOtroPanel: () => void
  children: ReactNode
}

// El modal de las tarjetas de un lead, ancho y en dos columnas: el mismo de «Nuevo lead» y de «Editar lead». Lo que va adentro (el esqueleto, el
// error con «Reintentar» y el formulario con su pie) cambia de cuerpo sin volver a montar el modal. El contenido del popup se va al cerrarse,
// pero el estado del formulario no puede irse con él (en el alta lo escrito vive hasta guardar): por eso lo de adentro no es hijo del `<Modal>`
// sino de este marco, y dibuja en sus dos ranuras con `<EnElMarco>`.
export function ModalDeTarjetas({
  abierto,
  titulo,
  descripcion,
  alCerrar,
  focoAlCerrar,
  pasarAOtroPanel,
  children,
}: Props) {
  const [cuerpo, setCuerpo] = useState<HTMLElement | null>(null)
  const [pie, setPie] = useState<HTMLElement | null>(null)
  const [conPie, setConPie] = useState(false)
  const [bloqueado, setBloqueado] = useState(false)
  const ajustes = useRef<Ajustes | null>(null)
  // Al abrir, el campo que abre activo si ya está dibujado; si todavía no (esperaba el código o lo leído), `useFocoAlLlegarAbierto` termina.
  const focoInicial = useCallback(() => ajustes.current?.campoActivo() ?? true, [])
  const registrar = useCallback((nuevos: Ajustes | null) => {
    ajustes.current = nuevos
  }, [])
  const marco = useMemo<Marco>(
    () => ({
      cuerpo,
      pie,
      pedirPie: setConPie,
      bloquear: setBloqueado,
      registrar,
      pasarAOtroPanel,
    }),
    [cuerpo, pie, registrar, pasarAOtroPanel],
  )

  return (
    <ContextoDelMarco value={marco}>
      <Modal
        abierto={abierto}
        alCerrar={() => {
          // Quien tiene el formulario sabe qué cierra Esc: con algo escrito, pregunta en el pie.
          if (ajustes.current) {
            ajustes.current.alCerrar()
          } else {
            alCerrar()
          }
        }}
        titulo={titulo}
        descripcion={descripcion}
        ancho="extenso"
        bloqueado={bloqueado}
        focoInicial={focoInicial}
        focoAlCerrar={focoAlCerrar}
        pie={conPie ? <div ref={setPie} className="contents" /> : undefined}
      >
        <div ref={setCuerpo} className="contents" />
      </Modal>
      {children}
    </ContextoDelMarco>
  )
}

// Dibuja `children` en el cuerpo o en el pie del modal. Con el modal cerrado no dibuja nada.
export function EnElMarco({ donde, children }: { donde: 'cuerpo' | 'pie'; children: ReactNode }) {
  const marco = use(ContextoDelMarco)
  const destino = donde === 'cuerpo' ? marco?.cuerpo : marco?.pie
  return destino ? createPortal(children, destino) : null
}

// Cómo avisarle al marco que se cierra porque se abre otra cosa («Lead creado», la ficha, Configuración): el foco no vuelve.
export function usePasoAOtroPanel(): () => void {
  return use(ContextoDelMarco)?.pasarAOtroPanel ?? sinMarco
}

const sinMarco = () => undefined

// Lo que el formulario le dice al marco: que tiene pie, si está guardando (no se cierra), qué cierra Esc y cuál es el campo activo.
export function useAjustesDelMarco(args: Ajustes & { bloqueado: boolean }) {
  const marco = use(ContextoDelMarco)
  const pedirPie = marco?.pedirPie
  const bloquear = marco?.bloquear
  const registrar = marco?.registrar
  useLayoutEffect(() => {
    pedirPie?.(true)
    return () => {
      pedirPie?.(false)
    }
  }, [pedirPie])
  useEffect(() => {
    bloquear?.(args.bloqueado)
  }, [bloquear, args.bloqueado])
  useEffect(
    () => () => {
      bloquear?.(false)
    },
    [bloquear],
  )
  useLayoutEffect(() => {
    registrar?.({ alCerrar: args.alCerrar, campoActivo: args.campoActivo })
  })
  useLayoutEffect(
    () => () => {
      registrar?.(null)
    },
    [registrar],
  )
}
