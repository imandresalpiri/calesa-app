import { conteoCorto } from '@/shared/lib/conteo'
import type { Permisos } from '@/shared/lib/permisos'
import { rutaDelGrupoDeLaBandeja } from '../../../entities/alertas/grupos'
import type { GrupoParaDibujar } from '../../../entities/alertas/estado-de-la-bandeja'
import { TARJETA_DEL_GRUPO } from './aspecto-del-grupo'
import { CabeceraDelGrupo } from './cabecera-del-grupo'
import { ErrorDelGrupo } from './error-del-grupo'
import { FilasDelGrupo } from './filas-del-grupo'

type Props = {
  grupo: GrupoParaDibujar
  permisos: Permisos
  ahora: Date
  zona: string
  // El origen de la bandeja: «Ver todos» lo lleva.
  origenId: string
}

// Un grupo de la bandeja del día: su cabecera, las primeras filas y «Ver todos». Uno que no cargó dice cuál y ofrece «Reintentar», con el alto de un grupo lleno.
export function GrupoDeLaBandeja({ grupo, permisos, ahora, zona, origenId }: Props) {
  if (grupo.estado === 'error') {
    return (
      <section aria-label={grupo.titulo} className={TARJETA_DEL_GRUPO}>
        <CabeceraDelGrupo grupo={grupo.grupo} titulo={grupo.titulo} />
        <div className="grid min-h-80 content-center">
          <ErrorDelGrupo titulo={grupo.titulo} />
        </div>
      </section>
    )
  }
  const { lectura } = grupo
  return (
    <section
      aria-labelledby={`grupo-${grupo.grupo}`}
      data-grupo={grupo.grupo}
      className={TARJETA_DEL_GRUPO}
    >
      <CabeceraDelGrupo
        grupo={grupo.grupo}
        titulo={grupo.titulo}
        cantidad={lectura.conteo ? conteoCorto(lectura.conteo) : null}
        verTodos={lectura.hayMas ? rutaDelGrupoDeLaBandeja(grupo.grupo, { origenId }) : null}
      />
      <FilasDelGrupo filas={lectura.filas} permisos={permisos} ahora={ahora} zona={zona} />
    </section>
  )
}
