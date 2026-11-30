'use client'

import { useRef } from 'react'
import { valorMostrado } from '@/shared/lib/campos'
import { Button } from '@/shared/ui/button'
import { ValorMostrado } from '@/shared/ui/campos'
import { TITULO_DE_BLOQUE } from '@/shared/ui/ficha-en-bloques'
import { useRegional } from '@/shared/ui/regional'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { EdicionDelMenu } from '../../../entities/acciones-de-lead'
import { CLAVE_DE_VER, VER_DATOS } from '../../../entities/bloques-de-la-ficha'
import type { PersonaDeCartera } from '../../../entities/cartera'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { CampoDeLead } from '../../../entities/campo'
import { campoDeNotas, datoDelCampo } from '../../../entities/datos-clave-del-lead'
import { datosPrincipalesDeLaFicha } from '../../../entities/datos-principales'
import type { LeadDeFicha } from '../../../entities/ficha'
import { usePanelDeLead } from '../hooks/use-panel-de-lead'
import { BotonDeInformacion } from './boton-de-informacion'
import { DatoPrincipalDeLaFicha } from './dato-principal'
import { ModalDeDatosDelLeadDiferido } from './diferidos'
import { SoloLaCartera } from './solo-la-cartera'

type Props = {
  ficha: LeadDeFicha
  // Los campos activos del layout (los desactivados no se muestran).
  campos: readonly CampoDeLead[]
  origen: { nombre: string; activo: boolean; icono: string | null } | null
  tipo: TipoDeLeadEnCatalogo | null
  // «Editar» o «Editar teléfonos» en «Ver más» (`edicionDelMenu()`); nulo, no se ofrece. Con «lead», las notas vacías ofrecen «Agregar notas».
  edicion: EdicionDelMenu | null
  // El dueño en la cartera viva (`duenoDe()`), para «Información del lead».
  dueno: PersonaDeCartera | null
}

// Dos columnas en los 24 rem de la columna; una en el celular angosto y con el texto al 200 % (en rem, caen columnas en vez de ensanchar).
const REJILLA = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-x-4 gap-y-3'

// «Notas», primero y a lo ancho de las dos columnas, hasta seis líneas (el texto entero, en «Ver más»). Vacías, «Sin notas» y, para quien
// puede editar el lead, «Agregar notas» (abre el panel de edición). Sin campo «Notas» no se dibuja.
function NotasDelLead({
  ficha,
  campos,
  alAgregar,
}: Pick<Props, 'ficha' | 'campos'> & { alAgregar: (() => void) | null }) {
  const { locale, zonaHoraria } = useRegional()
  const dato = datoDelCampo(campoDeNotas(campos), ficha.atributos, ficha.enCartera)
  if (dato.tipo === 'sin_campo') {
    return null
  }
  return (
    <div className="col-span-full grid min-w-0 gap-0.5" data-dato="notas">
      <dt className="text-(length:--text-xs) text-(--color-ink-soft)">{dato.campo.etiqueta}</dt>
      {dato.tipo === 'vacio' ? (
        <dd className="flex min-w-0 flex-wrap items-center gap-x-3 text-(length:--text-sm)">
          <span className="text-(--color-ink-faint)">Sin notas</span>
          {alAgregar ? (
            <Button
              type="button"
              variant="link"
              className="h-auto min-h-11 px-0 md:min-h-8"
              aria-haspopup="dialog"
              onClick={alAgregar}
            >
              Agregar notas
            </Button>
          ) : null}
        </dd>
      ) : (
        <dd className="line-clamp-6 min-w-0 text-(length:--text-sm) break-words whitespace-pre-line text-(--color-ink)">
          {dato.tipo === 'valor' ? (
            <ValorMostrado
              valor={valorMostrado(dato.campo, dato.valor, { locale, zona: zonaHoraria })}
            />
          ) : (
            <SoloLaCartera />
          )}
        </dd>
      )}
    </div>
  )
}

// «Datos» de la ficha: las notas primero, los datos principales que eligió la empresa (hasta 4, en su orden: `datosPrincipalesDeLaFicha()`;
// ninguno, sólo las notas) y «Ver más», que abre todo lo demás en un modal por la URL (`?ver=datos`). El ⓘ junto al título abre
// «Información del lead» (`?panel=informacion-del-lead`: el dueño, el número global y el alta). Los dos modales y su código llegan recién al
// abrirlos: no viajan en el documento.
export function DatosClaveDelLead({ ficha, campos, origen, tipo, edicion, dueno }: Props) {
  const ver = usePanelPorUrl(VER_DATOS, [], { clave: CLAVE_DE_VER })
  const panel = usePanelDeLead()
  const montado = useAbiertoAlgunaVez(ver.abierto)
  const verMas = useRef<HTMLButtonElement>(null)
  const principales = datosPrincipalesDeLaFicha({
    claves: ficha.datosPrincipales,
    campos,
    atributos: ficha.atributos,
    enCartera: ficha.enCartera,
  })
  return (
    <section aria-labelledby="datos-de-la-ficha" className="grid min-w-0 gap-3">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h2 id="datos-de-la-ficha" className={TITULO_DE_BLOQUE}>
          Datos
        </h2>
        <BotonDeInformacion ficha={ficha} dueno={dueno} />
      </div>
      <dl className={REJILLA}>
        <NotasDelLead
          ficha={ficha}
          campos={campos}
          alAgregar={
            edicion === 'lead'
              ? () => {
                  panel.abrir()
                }
              : null
          }
        />
        {principales.map((dato) => (
          <DatoPrincipalDeLaFicha key={dato.clave} {...{ dato, ficha, campos, origen, tipo }} />
        ))}
      </dl>
      <Button
        ref={verMas}
        type="button"
        variant="outline"
        className="h-11 w-full md:h-9"
        aria-haspopup="dialog"
        onClick={() => {
          ver.abrir()
        }}
      >
        Ver más
      </Button>
      {montado ? (
        <ModalDeDatosDelLeadDiferido
          abierto={ver.abierto}
          alCerrar={ver.cerrar}
          ficha={ficha}
          campos={campos}
          edicion={edicion}
          // Uno en lugar del otro, en la misma escritura de la URL: queda `?panel=editar-lead` sin `ver`.
          alEditar={() => {
            ver.cerrar()
            panel.abrir()
          }}
          focoAlCerrar={verMas}
        />
      ) : null}
    </section>
  )
}
