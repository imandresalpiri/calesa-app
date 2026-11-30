'use client'

import {
  Component,
  Suspense,
  createElement,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { Aviso } from './aviso'
import { Button } from './button'

// El código de un panel, un modal o una pestaña que se pide al usarse (`import()`), no al dibujar la
// pantalla (`.claude/rules/escala.md`). **Es el único lugar que carga código diferido**: ningún
// archivo importa `next/dynamic` (lo cuida el lint), porque sin red un `import()` que nunca se pidió
// falla al abrirlo, y sin este ayudante esa falla tumbaba la pantalla entera al `error.tsx`.
//
// Carga con un reintento. Si igual falla, dice «Sin conexión» *ahí*, con «Reintentar» (que vuelve a pedir
// el código), y deja el resto de la pantalla en pie: nada de lo escrito afuera se pierde. Una vez
// cargado, el componente queda guardado: volver a montarlo no suspende.
//
// El código se pide en un efecto y llega con un `setState`, no con `lazy`: lo que suspendió React lo
// revela con un reintento que espera 300 ms desde el último fallback, y cada primera apertura de un
// modal los pagaba enteros con el código ya bajado (`docs/RENDIMIENTO.md` › «Imagen de la tarjeta»).
//
// Uso: `export const ModalDeX = diferido(() => import('./modal-de-x').then((m) => m.ModalDeX))`, y se
// monta con `useAbiertoAlgunaVez(abierto)` cuando es un modal. Sólo corre en el navegador: en el
// servidor dibuja nada (igual que `ssr: false`), salvo `enFrio`.

type Cargador<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>

type Opciones<P> = {
  // Lo que se ve mientras llega el código (por defecto, nada).
  esqueleto?: ReactNode
  // Dónde se avisa si no llegó: `aqui`, en el lugar del componente; `pantalla`, en una barra fija abajo
  // (para los modales y paneles, que no tienen lugar propio hasta que abren).
  aviso?: 'aqui' | 'pantalla'
  // Con `aviso: 'aqui'`, lo que se dibuja bajo el aviso si el código no llegó, con las mismas props: una versión que no lo necesita (la
  // lista de fases bajo el diagrama del flujo). Así la pantalla sigue sirviendo sin red.
  respaldo?: (props: P) => ReactNode
  // La versión que no necesita el código, con las mismas props (la lista de campos sin el arrastre): se dibuja en el servidor, durante la
  // hidratación y mientras llega el código (en vez del esqueleto), y bajo el aviso si no llega (en vez del respaldo). Así lo que se ve no
  // espera al código y no salta cuando llega.
  enFrio?: (props: P) => ReactNode
  // Con `aviso: 'aqui'`, dónde va el aviso si el código no llegó: lo dibuja adentro de lo que devuelve (el área del lienzo dentro del marco
  // del editor de artes), en vez de arriba del respaldo o de la versión en frío.
  conElAviso?: (props: P, aviso: ReactNode) => ReactNode
}

export const ESPERA_DEL_REINTENTO_MS = 400
export const MENSAJE_SIN_CONEXION = 'Sin conexión. No se pudo abrir esto.'

const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms))

function comoComponente<P>(modulo: ComponentType<P> | { default: ComponentType<P> }) {
  return typeof modulo === 'function' ? modulo : modulo.default
}

// Pide el código y, si falla (un corte de red), lo vuelve a pedir una vez.
async function cargarConReintento<P>(cargar: Cargador<P>): Promise<ComponentType<P>> {
  try {
    return comoComponente(await cargar())
  } catch {
    await esperar(ESPERA_DEL_REINTENTO_MS)
    return comoComponente(await cargar())
  }
}

type PropsDelLimite = {
  aviso: 'aqui' | 'pantalla'
  // El código no llegó, tampoco con su reintento: el aviso, igual que si algo cayera adentro.
  sinCodigo: boolean
  alReintentar: () => void
  respaldo: ReactNode
  ubicar: ((aviso: ReactNode) => ReactNode) | null
  children: ReactNode
}

class LimiteDeCarga extends Component<PropsDelLimite, { fallo: boolean }> {
  override state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('No se pudo cargar el código diferido', error.message, info.componentStack)
  }

  override render() {
    if (!this.state.fallo && !this.props.sinCodigo) {
      return this.props.children
    }
    const aviso = (
      <Aviso tono="peligro" className="items-center">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {MENSAJE_SIN_CONEXION}
          <Button type="button" size="sm" variant="outline" onClick={this.props.alReintentar}>
            Reintentar
          </Button>
        </span>
      </Aviso>
    )
    if (this.props.aviso === 'pantalla') {
      return <div className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-md">{aviso}</div>
    }
    if (this.props.ubicar) {
      return this.props.ubicar(aviso)
    }
    return this.props.respaldo === null ? (
      aviso
    ) : (
      <div className="grid min-w-0 gap-3">
        {aviso}
        {this.props.respaldo}
      </div>
    )
  }
}

const SIN_SUSCRIPCION = () => () => {}

export function diferido<P extends object>(
  cargar: Cargador<P>,
  { esqueleto = null, aviso = 'pantalla', respaldo, enFrio, conElAviso }: Opciones<P> = {},
): ComponentType<P> {
  let resuelto: ComponentType<P> | undefined
  // Una sola carga en vuelo para todas las instancias; si falla, la próxima la vuelve a pedir.
  let enVuelo: Promise<ComponentType<P>> | null = null

  const pedir = () => {
    enVuelo ??= cargarConReintento(cargar).then(
      (componente) => {
        resuelto = componente
        return componente
      },
      (error: unknown) => {
        enVuelo = null
        throw error
      },
    )
    return enVuelo
  }

  function Diferido(props: P) {
    // Falso en el servidor y en la hidratación, verdadero después: sin `ssr` y sin saltos.
    const enElNavegador = useSyncExternalStore(
      SIN_SUSCRIPCION,
      () => true,
      () => false,
    )
    const [intento, setIntento] = useState(0)
    // Si el código ya estaba cargado al montarse, se dibuja directo. Si no, va dentro del límite de carga
    // y **sigue dentro** mientras viva esta instancia: cambiar de camino cuando termina de cargar
    // desmontaría el componente y perdería su estado (lo escrito, el resultado de una acción).
    const [yaCargado] = useState(() => resuelto !== undefined)
    const [cargado, setCargado] = useState(() => resuelto)
    // El intento cuyo código no llegó (el aviso es de ese intento: «Reintentar» lo limpia).
    const [falloEn, setFalloEn] = useState<number | null>(null)
    useEffect(() => {
      if (!enElNavegador || cargado !== undefined) {
        return
      }
      let vigente = true
      void pedir().then(
        (componente) => {
          if (vigente) setCargado(() => componente)
        },
        (error: unknown) => {
          console.warn('No se pudo cargar el código diferido', String(error))
          if (vigente) setFalloEn(intento)
        },
      )
      return () => {
        vigente = false
      }
    }, [enElNavegador, cargado, intento])
    if (!enElNavegador) {
      return enFrio ? enFrio(props) : null
    }
    if (yaCargado && resuelto) {
      return createElement(resuelto, props)
    }
    const mientras = enFrio ? enFrio(props) : esqueleto
    const debajo = respaldo ?? enFrio
    return (
      <LimiteDeCarga
        key={intento}
        aviso={aviso}
        sinCodigo={falloEn === intento}
        respaldo={aviso === 'aqui' && debajo ? debajo(props) : null}
        ubicar={
          aviso === 'aqui' && conElAviso
            ? (avisoSinConexion) => conElAviso(props, avisoSinConexion)
            : null
        }
        alReintentar={() => {
          setIntento((n) => n + 1)
        }}
      >
        {/* Lo que suspenda adentro, ya cargado, espera aquí y no en la pantalla. */}
        <Suspense fallback={mientras}>
          {cargado ? createElement(cargado, props) : mientras}
        </Suspense>
      </LimiteDeCarga>
    )
  }
  Diferido.displayName = 'Diferido'
  return Diferido
}
