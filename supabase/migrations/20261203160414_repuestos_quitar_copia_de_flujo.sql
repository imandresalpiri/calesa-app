-- La función que copió el flujo de repuestos sin vehículo a cada origen sólo la llama la migración que la creó, al aplicarse: nada más
-- la usa y la próxima base aplastada no la lleva.
drop function public._repuestos_copiar_flujo_a_origen(uuid);
