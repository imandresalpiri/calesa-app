-- La restricción `fases_posicion_rango` otra vez, con el CHECK escrito ya aplanado, tal como lo guarda Postgres y lo vuelca
-- `pg_dump` (`>=`/`<=` con los literales convertidos a numeric): misma semántica que `between -10000 and 10000`. Así la base aplastada
-- y la que viene de las migraciones dicen lo mismo con las mismas palabras.
alter table public.fases drop constraint fases_posicion_rango;
alter table public.fases
  add constraint fases_posicion_rango check (
    (((posicion_x >= ('-10000'::integer)::numeric) and (posicion_x <= (10000)::numeric))
      and ((posicion_y >= ('-10000'::integer)::numeric) and (posicion_y <= (10000)::numeric)))
  );
