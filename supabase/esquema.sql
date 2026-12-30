-- Dias de Marmita · banco no Supabase (projeto site-do-dias)
-- Rodar no SQL Editor do projeto. Pode rodar de novo sem estragar nada: cada parte confere se já existe.
--
-- O que tem aqui:
--   loja          um registro só, com tudo o que o painel salva (cardápio, preços, entrega, ajustes) em JSON
--   donos         e-mails que podem entrar no painel e salvar
--   loja_publica  o que o site lê: os dados da loja e a hora do servidor, numa chamada só
--   fotos         pasta de fotos dos produtos (qualquer um vê; só dono envia ou apaga)
--
-- Segurança: o site usa a chave pública (publishable). Com ela dá só para LER a loja.
-- Para salvar, a pessoa precisa estar logada E ter o e-mail na tabela donos.

-- ---------- loja ----------
create table if not exists public.loja (
  id             smallint primary key default 1 check (id = 1),   -- sempre um registro só
  dados          jsonb not null default '{}'::jsonb,              -- vazio = site usa o padrão de dados.js
  atualizado_em  timestamptz not null default now(),
  atualizado_por text
);
insert into public.loja (id) values (1) on conflict (id) do nothing;

-- ---------- donos ----------
create table if not exists public.donos (
  email text primary key check (email = lower(email))
);

alter table public.loja  enable row level security;
alter table public.donos enable row level security;

-- quem está logado é dono?
create or replace function public.eh_dono() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.donos where email = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;
revoke all on function public.eh_dono() from public;
grant execute on function public.eh_dono() to anon, authenticated;

-- só ler e atualizar; ninguém pelo site cria ou apaga o registro da loja, nem mexe na lista de donos
revoke all on public.loja, public.donos from anon;
revoke insert, delete, truncate on public.loja  from authenticated;
revoke insert, update, delete, truncate on public.donos from authenticated;
-- o dono logado lê e salva só a coluna dados (a regra abaixo confere se é dono); o site lê por loja_publica
grant select on public.loja to authenticated;
grant update (dados) on public.loja to authenticated;
grant select on public.donos to authenticated;

-- só dono lê a tabela direto (ela guarda o e-mail de quem salvou por último); o site lê por loja_publica
drop policy if exists "todos leem a loja" on public.loja;
drop policy if exists "donos leem a loja" on public.loja;
create policy "donos leem a loja" on public.loja
  for select to authenticated using (public.eh_dono());

drop policy if exists "donos atualizam a loja" on public.loja;
create policy "donos atualizam a loja" on public.loja
  for update to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "dono ve o proprio cadastro" on public.donos;
create policy "dono ve o proprio cadastro" on public.donos
  for select to authenticated using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- guarda quando e quem salvou por último
create or replace function public.carimba_loja() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em  := now();
  new.atualizado_por := auth.jwt() ->> 'email';
  return new;
end $$;
drop trigger if exists carimba_loja on public.loja;
create trigger carimba_loja before update on public.loja
  for each row execute function public.carimba_loja();

-- ---------- o que o site lê ----------
create or replace function public.loja_publica() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'dados', (select dados from public.loja where id = 1),
    'agora', now()                                   -- hora do servidor: aberto/fechado não depende do relógio do celular
  )
$$;
revoke all on function public.loja_publica() from public;
grant execute on function public.loja_publica() to anon, authenticated;

-- ---------- fotos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "donos enviam fotos" on storage.objects;
create policy "donos enviam fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.eh_dono());

drop policy if exists "donos trocam fotos" on storage.objects;
create policy "donos trocam fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.eh_dono());

drop policy if exists "donos apagam fotos" on storage.objects;
create policy "donos apagam fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.eh_dono());

-- ---------- quem pode entrar no painel ----------
-- Antes de tudo: em Authentication > Sign In / Providers, deixe "Allow new users to sign up" DESLIGADO.
-- Ligado, um estranho pode criar a conta com o e-mail de um dono antes dele.
-- Depois de criar a conta de cada dono em Authentication > Users, coloque o e-mail aqui (em minúsculas):
-- insert into public.donos (email) values ('dono@exemplo.com') on conflict do nothing;

-- apagar foto pela API também precisa poder "ver" o arquivo
drop policy if exists "donos veem fotos" on storage.objects;
create policy "donos veem fotos" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and public.eh_dono());
