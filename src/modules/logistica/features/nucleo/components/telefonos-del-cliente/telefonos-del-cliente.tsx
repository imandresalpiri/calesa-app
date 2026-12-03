'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { RUTAS } from '@/shared/lib/rutas'
import { Button } from '@/shared/ui/button'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { AccionesDelTelefono } from './acciones-del-telefono'
import { BotonDeTodosLosTelefonos } from './boton-de-todos-los-telefonos'
import { PopoverDeTelefonosDiferido } from './diferidos'
import { CAJA_DEL_CLIENTE, RENGLON_DEL_NOMBRE, RENGLON_DEL_TELEFONO } from './estilos'
import type { EstadoDeTelefonosDelCliente, TelefonoParaMostrar } from './tipos'

// «+N»: en frío, un botón suelto; al tocarlo se pide el popover y queda montado.
function TodosLosTelefonos({
  nombre,
  telefonos,
}: {
  nombre: string
  telefonos: TelefonoParaMostrar[]
}) {
  const [abierto, setAbierto] = useState(false)
  const montado = useAbiertoAlgunaVez(abierto)
  if (!montado) {
    return (
      <BotonDeTodosLosTelefonos
        nombre={nombre}
        total={telefonos.length}
        onClick={() => {
          setAbierto(true)
        }}
      />
    )
  }
  return (
    <PopoverDeTelefonosDiferido
      abierto={abierto}
      alCambiar={setAbierto}
      nombre={nombre}
      telefonos={telefonos}
    />
  )
}

function Estado({ estado }: { estado: Exclude<EstadoDeTelefonosDelCliente, { tipo: 'cliente' }> }) {
  const router = useRouter()
  if (estado.tipo === 'error') {
    return (
      <div role="alert" className={RENGLON_DEL_TELEFONO}>
        <p className="min-w-0 truncate text-(length:--text-sm) text-(--color-ink)">
          No se pudieron leer los teléfonos
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-[44px] shrink-0 md:h-8"
          onClick={() => {
            router.refresh()
          }}
        >
          Reintentar
        </Button>
      </div>
    )
  }
  return (
    <p className={`${RENGLON_DEL_TELEFONO} text-(length:--text-sm) text-(--color-ink-soft)`}>
      {estado.tipo === 'sin_cliente' ? 'Sin cliente vinculado' : 'El cliente no está disponible'}
    </p>
  )
}

// Los teléfonos del cliente (docs/GLOSARIO.md › «Teléfonos del cliente») en la cabecera de la unidad: «Cliente · <nombre>» y, debajo, el principal
// con copiar, WhatsApp y llamar; con extras, «+N» abre todos. Sin lead, con el lead fuera de alcance o si la lectura falló, lo dice en el mismo
// lugar y del mismo tamaño. Con `leadId` (sólo llega con `logistica.cliente.ver`), el nombre y el número principal abren la ficha del cliente; sin él, son
// texto. Copiar, WhatsApp, llamar y «+N» siguen aparte.
export function TelefonosDelCliente({ estado }: { estado: EstadoDeTelefonosDelCliente }) {
  return (
    <div
      role="group"
      aria-label="Cliente"
      data-slot="cliente-de-la-unidad"
      className={CAJA_DEL_CLIENTE}
    >
      {estado.tipo === 'cliente' ? (
        <ConElCliente {...estado} />
      ) : (
        <>
          <p className={RENGLON_DEL_NOMBRE}>Cliente</p>
          <Estado estado={estado} />
        </>
      )}
    </div>
  )
}

type ElCliente = Omit<Extract<EstadoDeTelefonosDelCliente, { tipo: 'cliente' }>, 'tipo'>

// El renglón del nombre y el del número recortan lo que sobra: el aro de foco va por dentro para que no se corte.
const ENLACE = '-outline-offset-2 underline underline-offset-2 hover:text-(--color-primario-ink)'

const NUMERO = 'truncate text-(length:--text-sm) text-(--color-ink) tabular-nums'

function ConElCliente({ nombre, leadId, telefonos }: ElCliente) {
  const [principal] = telefonos
  const ficha = leadId === null ? null : (`${RUTAS.leads}/${leadId}` as Route)
  return (
    <>
      <p className={RENGLON_DEL_NOMBRE} title={nombre}>
        Cliente ·{' '}
        {ficha ? (
          <Link
            href={ficha}
            aria-label={`Abrir la ficha de ${nombre}`}
            className={`font-medium text-(--color-ink) ${ENLACE}`}
          >
            {nombre}
          </Link>
        ) : (
          <span className="font-medium text-(--color-ink)">{nombre}</span>
        )}
      </p>
      {principal ? (
        <div className={RENGLON_DEL_TELEFONO}>
          {ficha ? (
            // Del alto del renglón (44 px en el celular): el blanco táctil de la ficha, porque el renglón del nombre es más bajo.
            <Link
              href={ficha}
              aria-label={`Abrir la ficha de ${nombre} (${principal.mostrado})`}
              className={`flex h-full min-w-0 items-center ${ENLACE}`}
            >
              <span className={NUMERO}>{principal.mostrado}</span>
            </Link>
          ) : (
            <span className={`min-w-0 ${NUMERO}`}>{principal.mostrado}</span>
          )}
          <AccionesDelTelefono telefono={principal} />
          {telefonos.length > 1 ? (
            <TodosLosTelefonos nombre={nombre} telefonos={telefonos} />
          ) : null}
        </div>
      ) : null}
    </>
  )
}
