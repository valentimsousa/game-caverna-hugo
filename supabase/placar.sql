-- Labregos: top 10 partilhado no Supabase.
-- Cola tudo no SQL Editor do teu projeto Supabase e carrega em Run. Podes correr outra vez sem problema.

create table if not exists public.placar (
  chave  text primary key,          -- nome em minúsculas: cada nome fica só com o seu melhor resultado
  nome   text   not null,
  heroi  text   not null default 'hugo',
  pontos integer not null,
  onda   integer not null,
  nivel  integer not null default 1,
  at     bigint  not null
);
create index if not exists placar_ordem on public.placar (pontos desc, at asc);

-- qualquer pessoa pode ler o top; ninguém escreve diretamente na tabela
alter table public.placar enable row level security;
drop policy if exists "ler placar" on public.placar;
create policy "ler placar" on public.placar for select to anon, authenticated using (true);
revoke insert, update, delete on public.placar from anon, authenticated;
grant select on public.placar to anon, authenticated;

-- a única forma de escrever: valida os dados e guarda só se for o melhor desse nome
create or replace function public.enviar_placar(p_nome text, p_heroi text, p_pontos integer, p_onda integer, p_nivel integer)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  n text;
  k text;
  atual integer;
  melhorou boolean := true;
  pos integer;
begin
  n := left(btrim(regexp_replace(regexp_replace(coalesce(p_nome, ''), '[^[:alnum:] ._!?''-]', '', 'g'), '\s+', ' ', 'g')), 16);
  if n = '' or p_pontos is null or p_pontos < 0 or p_pontos >= 1000000000
     or p_onda is null or p_onda < 0 or p_onda >= 10000 then
    raise exception 'dados inválidos';
  end if;
  -- minúsculas também nas letras acentuadas, seja qual for a configuração da base de dados
  k := lower(translate(n, 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'áàâãäéèêëíìîïóòôõöúùûüçñ'));

  select pontos into atual from placar where chave = k;
  if found and atual >= p_pontos then
    melhorou := false;
  else
    insert into placar (chave, nome, heroi, pontos, onda, nivel, at)
    values (k, n, case when p_heroi = 'alice' then 'alice' else 'hugo' end, p_pontos, p_onda,
            greatest(coalesce(p_nivel, 1), 1), (extract(epoch from now()) * 1000)::bigint)
    on conflict (chave) do update
      set nome = excluded.nome, heroi = excluded.heroi, pontos = excluded.pontos,
          onda = excluded.onda, nivel = excluded.nivel, at = excluded.at;
    -- guarda só os 100 melhores
    delete from placar where chave in (select chave from placar order by pontos desc, at asc offset 100);
  end if;

  select r into pos from (select chave, row_number() over (order by pontos desc, at asc) as r from placar) t where chave = k;
  return json_build_object(
    'top', (select coalesce(json_agg(t), '[]'::json) from (select nome, heroi, pontos, onda, nivel, at from placar order by pontos desc, at asc limit 10) t),
    'posicao', pos,
    'melhorou', melhorou
  );
end;
$$;

revoke all on function public.enviar_placar(text, text, integer, integer, integer) from public;
grant execute on function public.enviar_placar(text, text, integer, integer, integer) to anon, authenticated;
