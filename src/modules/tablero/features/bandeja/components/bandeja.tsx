import { UserRoundXIcon } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'
import { ZONA_POR_DEFECTO } from '@/shared/lib/fechas'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { EstadoVacio } from '@/shared/ui/estados'
import { BLOQUES_BANDEJA } from '../../../entities/bandeja'
import {
  disposicionDeInicio,
  type PreferenciaDeInicio,
} from '../../../entities/disposicion-de-inicio'
import { bloquesParaMontar } from '../bloques/registro'
import { RejillaDeInicio } from '../personalizar/rejilla-de-inicio'
import { EsqueletoDeBloque } from './esqueleto-de-bloque'
import { LimiteDeBloque } from './limite-de-bloque'
import { MontajeDeBloque } from './montaje-de-bloque'

// Lo que la bandeja puede mostrar (sale del catálogo, nunca de una lista aparte) y a quién pedir acceso.
const DESCRIPCION_SIN_BLOQUES = `Acá aparecen ${BLOQUES_BANDEJA.map((bloque) => bloque.titulo.toLowerCase()).join(', ')}, según lo que permite tu rol, y el tuyo no incluye ninguno todavía. Si te falta acceso, pídeselo a quien administra el equipo.`

type Props = {
  nombre: string
  permisos: Permisos
  // La persona entró pero nadie le asignó un rol todavía.
  sinRol: boolean
  // La zona horaria de la empresa: de ella sale qué es «hoy».
  zona?: string
  // Lo que la persona eligió en «Personalizar» (`inicio.bloques`); sin elegir, Inicio como viene.
  preferencia?: PreferenciaDeInicio
}

// Inicio: la bandeja de trabajo. No es un tablero de métricas (eso es `/tablero`): es lo que hay
// que hacer ahora, armado con los permisos de quien entra. Cada bloque lee por su cuenta tras su
// `<Suspense>`: uno lento o caído no frena ni tumba a los demás. Un bloque apagado no se monta: no se lee.
export function Bandeja({
  nombre,
  permisos,
  sinRol,
  zona = ZONA_POR_DEFECTO,
  preferencia = null,
}: Props) {
  const bloques = bloquesParaMontar(permisos)
  const prendidos = new Set(
    disposicionDeInicio(
      bloques.map((montaje) => montaje.bloque),
      preferencia,
    )
      .filter((fila) => fila.visible)
      .map((fila) => fila.clave),
  )
  const cuerpos = Object.fromEntries(
    bloques
      .filter((montaje) => prendidos.has(montaje.bloque.clave))
      .map((montaje) => [
        montaje.bloque.clave,
        <LimiteDeBloque key={montaje.bloque.clave}>
          <Suspense fallback={<EsqueletoDeBloque />}>
            <MontajeDeBloque montaje={montaje} zona={zona} permisos={permisos} />
          </Suspense>
        </LimiteDeBloque>,
      ]),
  )

  return (
    <div className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="text-(length:--text-xl) font-semibold text-(--color-ink)">Hola, {nombre}</h1>
        {bloques.length > 0 ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Lo que hay para hacer hoy, según lo que tu rol te permite.
          </p>
        ) : null}
        {puede(permisos, 'tablero.metricas.ver') ? (
          <Link
            href="/tablero"
            className="w-fit text-(length:--text-sm) text-(--color-primario) underline underline-offset-2"
          >
            Ver el tablero
          </Link>
        ) : null}
      </header>

      {bloques.length === 0 ? (
        <div className="rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)">
          {sinRol ? (
            <EstadoVacio
              Icono={UserRoundXIcon}
              titulo="Aún no tienes un rol, avisa al dueño"
              descripcion="Tu cuenta ya funciona. En cuanto te asignen un rol vas a ver acá tu trabajo y el menú con tus secciones."
            />
          ) : (
            <EstadoVacio
              titulo="Tu rol todavía no tiene trabajo en la bandeja"
              descripcion={DESCRIPCION_SIN_BLOQUES}
            />
          )}
        </div>
      ) : (
        <RejillaDeInicio
          bloques={bloques.map(({ bloque }) => ({ clave: bloque.clave, titulo: bloque.titulo }))}
          preferencia={preferencia}
          cuerpos={cuerpos}
        />
      )}
    </div>
  )
}
