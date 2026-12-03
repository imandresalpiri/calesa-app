export const ID_DEL_ROTULO_DEL_FLUJO = 'rotulo-del-flujo-sin-vehiculo'

// Qué flujo configura la pestaña: el de los proyectos sin vehículo (el de un origen, en su pestaña Fases). Va en la página y no en la pestaña: ahí, en el celular con el texto al 200 %, no
// cabe. El esqueleto lo dibuja igual, así nada salta al llegar el editor, que se nombra con él.
export function RotuloDelFlujo() {
  return (
    <h2
      id={ID_DEL_ROTULO_DEL_FLUJO}
      className="text-(length:--text-lg) font-semibold text-(--color-ink)"
    >
      Flujo de los proyectos sin vehículo
    </h2>
  )
}
