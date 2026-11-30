import { nombresDeLaTanda, textoDeLaTanda } from '../../../entities/items/alta'

// Lo agregado en esta apertura de «Agregar ítem»: cuántos van y los nombres de los últimos. Reserva tres renglones (el título y hasta dos de nombres): al agregar el primero nada baja.
export function TandaDelAlta({ agregados }: { agregados: readonly string[] }) {
  const nombres = nombresDeLaTanda(agregados)
  return (
    <div role="status" className="min-h-[3lh] text-(length:--text-sm) text-(--color-ink-soft)">
      <p className={agregados.length === 0 ? '' : 'font-medium text-(--color-ink)'}>
        {textoDeLaTanda(agregados.length)}
      </p>
      {nombres.length === 0 ? null : (
        <p className="line-clamp-2 [overflow-wrap:anywhere]">{nombres.join(' · ')}</p>
      )}
    </div>
  )
}
