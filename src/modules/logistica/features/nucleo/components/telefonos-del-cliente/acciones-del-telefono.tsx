'use client'

import { CopyIcon, MessageCircleIcon, PhoneIcon } from 'lucide-react'
import { copiarTexto, MOTIVO_SIN_PORTAPAPELES } from '@/shared/lib/compartir'
import { Button, buttonVariants } from '@/shared/ui/button'
import { avisar, avisarExito } from '@/shared/ui/toasts'
import {
  enlaceDeLlamada,
  enlaceDeWhatsApp,
  numeroInternacional,
} from '../../../../entities/nucleo/telefonos-del-cliente'
import { TAMANO_DEL_ICONO } from './estilos'

type Props = {
  // Los dígitos con su código de país (`numero`) y cómo se muestran (`mostrado`, `telefonoParaMostrar`).
  telefono: { numero: string; mostrado: string }
}

const ICONO = buttonVariants({ variant: 'ghost', size: 'icon', className: TAMANO_DEL_ICONO })

// Las tres acciones de un teléfono del cliente: copiarlo, escribirle por WhatsApp y llamarlo. Sólo un enlace y un botón: sobre la cabecera,
// sólo ellos reciben el clic (el resto deja pasar al toque que abre la ficha). Si el navegador no deja copiar, lo dice; el número sigue a la vista.
export function AccionesDelTelefono({ telefono }: Props) {
  const { numero, mostrado } = telefono
  const copiar = async () => {
    try {
      await copiarTexto(numeroInternacional(numero))
      avisarExito('Teléfono copiado.')
    } catch {
      avisar(MOTIVO_SIN_PORTAPAPELES)
    }
  }
  return (
    <div className="flex shrink-0 items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={TAMANO_DEL_ICONO}
        aria-label={`Copiar ${mostrado}`}
        title={`Copiar ${mostrado}`}
        onClick={() => {
          void copiar()
        }}
      >
        <CopyIcon aria-hidden />
      </Button>
      <a
        href={enlaceDeWhatsApp(numero)}
        target="_blank"
        rel="noopener noreferrer"
        className={ICONO}
        aria-label={`WhatsApp a ${mostrado}`}
        title={`WhatsApp a ${mostrado}`}
      >
        <MessageCircleIcon aria-hidden />
      </a>
      <a
        href={enlaceDeLlamada(numero)}
        className={ICONO}
        aria-label={`Llamar a ${mostrado}`}
        title={`Llamar a ${mostrado}`}
      >
        <PhoneIcon aria-hidden />
      </a>
    </div>
  )
}
