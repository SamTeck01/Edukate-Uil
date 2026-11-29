-- 0002a_material_chunks.sql — T3.0 Buhari ingestion: page-tagged text chunks + embeddings per material.
-- Embeddings: nvidia/nemotron-3.5-embed-1b = 2048 dims. pgvector indexes cap at 2000 dims for `vector`,
-- so we store halfvec(2048) (HNSW supports up to 4000).
create extension if not exists vector with schema extensions;

alter table materials
  add column ingest_status text not null default 'pending' check (ingest_status in ('pending','processing','ready','failed','unsupported')),
  add column ingest_error text,
  add column ingested_at timestamptz;

create table material_chunks (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid not null references materials(id) on delete cascade,
  page int not null,
  chunk_index int not null,
  content text not null,
  token_estimate int not null,
  embedding extensions.halfvec(2048) not null,
  created_at timestamptz not null default now(),
  unique (material_id, chunk_index)
);
create index material_chunks_material_page_idx on material_chunks(material_id, page);
create index material_chunks_embedding_idx on material_chunks using hnsw (embedding extensions.halfvec_cosine_ops);

alter table material_chunks enable row level security;
-- Readable only when the parent material is readable to the caller (RLS on materials applies inside the subquery).
create policy chunks_read on material_chunks for select using (
  auth.uid() is not null and exists (select 1 from materials m where m.id = material_id)
);
-- No insert/update/delete policies: writes happen only through the staff-only SECURITY DEFINER functions below.

-- Replace (or append, for later batches) a material's chunks. Staff only; never callable by students.
create or replace function replace_material_chunks(p_material uuid, p_chunks jsonb, p_append boolean default false)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not p_append then delete from material_chunks where material_id = p_material; end if;
  insert into material_chunks (material_id, page, chunk_index, content, token_estimate, embedding)
  select p_material, (c->>'page')::int, (c->>'chunk_index')::int, c->>'content', (c->>'token_estimate')::int, (c->>'embedding')::halfvec(2048)
  from jsonb_array_elements(p_chunks) c;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function set_ingest_status(p_material uuid, p_status text, p_error text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_status not in ('pending','processing','ready','failed','unsupported') then raise exception 'bad_status'; end if;
  update materials set ingest_status = p_status, ingest_error = p_error,
    ingested_at = case when p_status = 'ready' then now() else ingested_at end
  where id = p_material;
end $$;

revoke execute on function replace_material_chunks(uuid, jsonb, boolean) from public, anon;
revoke execute on function set_ingest_status(uuid, text, text) from public, anon;
grant execute on function replace_material_chunks(uuid, jsonb, boolean) to authenticated;
grant execute on function set_ingest_status(uuid, text, text) to authenticated;

-- Retrieval for Buhari: ONE material only (never searches across materials). INVOKER so RLS still applies.
create or replace function match_chunks(p_material uuid, p_query extensions.halfvec(2048), p_k int default 6)
returns table (page int, content text, similarity float)
language sql stable set search_path = public, extensions as $$
  select c.page, c.content, (1 - (c.embedding <=> p_query))::float as similarity
  from material_chunks c
  where c.material_id = p_material
  order by c.embedding <=> p_query
  limit least(greatest(p_k, 1), 20);
$$;
revoke execute on function match_chunks(uuid, extensions.halfvec, int) from public, anon;
grant execute on function match_chunks(uuid, extensions.halfvec, int) to authenticated;
