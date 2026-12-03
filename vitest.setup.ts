import { configure } from '@testing-library/dom'
import '@testing-library/jest-dom/vitest'

// `findBy*` y `waitFor` esperan 1 s de fábrica: con la máquina cargada, abrir un panel cuyo código se pide al usarse tarda más y la prueba
// caía con «Unable to find role». Lo que de verdad no aparece sigue cayendo, sólo que a los 5 s.
configure({ asyncUtilTimeout: 5_000 })

// jsdom no trae `ResizeObserver` (los hooks que miden una caja lo usan: `useDesborde`, el cuerpo de un `<Modal>`): uno que no observa nada. Un
// test que necesita disparar un cambio de tamaño pone el suyo con `vi.stubGlobal('ResizeObserver', …)`.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
