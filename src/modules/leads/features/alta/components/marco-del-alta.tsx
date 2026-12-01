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
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Modal } from '@/shared/ui/modal'
import { usePanelDeAlta } from '../hooks/use-panel-de-alta'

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

// Quién tenía el foco cuando se abrió el alta (el botón «Nuevo», la acción rápida): adonde vuelve al cerrar «Lead creado», que se abre
// cuando ese botón ya no tiene el foco. Uno por pestaña, como el alta.
let quienAbrio: HTMLElement | null = null

export function focoDeQuienAbrioElAlta(): HTMLElement | true {
  return quienAbrio?.isConnected ? quienAbrio : true
}

// El foco de antes de abrir, salvo que venga de otro diálogo («Crear otro lead» de «Lead creado»): ahí sigue valiendo el de la primera vez.
function anotarQuienAbrio() {
  const activo = document.activeElement
  if (
    activo instanceof HTMLElement &&
    activo !== document.body &&
    !activo.closest('[role="dialog"]')
  ) {
    quienAbrio = activo
  }
}

// El foco al cerrar: al pasar a otro panel («Lead creado», la ficha) no vuelve (lo toma el que se abre). Abierto con `?elegir=` desde el «+»
// del panel del cliente, quien lo abrió ya no existe: vuelve a la barra «Cliente» (`data-elige`). Si no, a quien lo abrió, como siempre.
function useFocoAlCerrar(abierto: boolean, paraElegir: string | null) {
  const pasando = useRef(false)
  // El último `?elegir=` visto con el alta abierta: al cerrar (y al guardar) la URL ya no lo trae.
  const elegida = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (abierto) {
      pasando.current = false
      elegida.current = paraElegir
      anotarQuienAbrio()
    }
  }, [abierto, paraElegir])
  // Funciones estables: el modal no se entera de un cambio que no hay.
  const foco = useCallback(() => {
    if (pasando.current) {
      return false
    }
    return elegida.current === null
      ? true
      : (document.querySelector<HTMLElement>(`[data-elige="${elegida.current}"]`) ?? true)
  }, [])
  const pasarAOtroPanel = useCallback(() => {
    pasando.current = true
  }, [])
  return { foco, pasarAOtroPanel }
}

// El único `<Modal>` de «Nuevo lead» (`?panel=nuevo-lead`), ancho, con las tarjetas en dos columnas. Está montado siempre y cerrado; lo
// que va adentro (el esqueleto, el error con «Reintentar» y el formulario con su pie) cambia de cuerpo sin volver a montar el modal. El
// contenido del popup se va al cerrarse, pero el estado del alta no puede irse con él (lo escrito vive hasta guardar): por eso lo de
// adentro no es hijo del `<Modal>` sino de este marco, y dibuja en sus dos ranuras con `<EnElMarco>`.
export function MarcoDelAlta({ children }: { children: ReactNode }) {
  const panel = usePanelDeAlta()
  const [cuerpo, setCuerpo] = useState<HTMLElement | null>(null)
  const [pie, setPie] = useState<HTMLElement | null>(null)
  const [conPie, setConPie] = useState(false)
  const [bloqueado, setBloqueado] = useState(false)
  const ajustes = useRef<Ajustes | null>(null)
  const { foco, pasarAOtroPanel } = useFocoAlCerrar(panel.abierto, panel.paraElegir)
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
        abierto={panel.abierto}
        alCerrar={() => {
          // Quien tiene el formulario sabe qué cierra Esc: con algo escrito, pregunta en el pie.
          if (ajustes.current) {
            ajustes.current.alCerrar()
          } else {
            panel.cerrar()
          }
        }}
        titulo="Nuevo lead"
        ancho="extenso"
        bloqueado={bloqueado}
        focoInicial={focoInicial}
        focoAlCerrar={foco}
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

// Cómo avisarle al marco que el alta se cierra porque se abre otra cosa («Lead creado», la ficha, Configuración): el foco no vuelve.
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
