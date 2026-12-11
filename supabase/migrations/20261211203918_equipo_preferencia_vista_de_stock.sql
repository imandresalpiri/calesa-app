-- La vista del stock de repuestos (`repuestos.stock_vista`, T931): tabla o tarjetas en escritorio, como las otras listas. La base sólo admite esas dos palabras.
alter table public.preferencias_usuario
  add constraint preferencias_vista_de_stock_valida
  check (clave <> 'repuestos.stock_vista' or valor = any (array['"tabla"'::jsonb, '"tarjetas"'::jsonb]));
