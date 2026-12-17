-- 1. Enable pgvector: adds the `vector` column type and distance operators.
create extension if not exists vector with schema extensions;

-- 2. One row per knowledge-base section.
create table if not exists public.kb_sections (
  section_id   text primary key,
  doc_id       text not null,
  doc_title    text not null,
  status       text not null check (status in ('current', 'archived')),
  title        text not null,
  content      text not null,
  content_hash text not null,
  embedding    extensions.vector(768) not null
);

-- 3. Only our backend (the secret key) may touch this table.
alter table public.kb_sections enable row level security;
revoke all on public.kb_sections from anon, authenticated;
grant select, insert, update, delete on public.kb_sections to service_role;

-- 4. The search: return the sections closest in meaning to a query vector.
create or replace function public.match_kb_sections(
  query_embedding  extensions.vector(768),
  match_count      int     default 5,
  include_archived boolean default false
)
returns table (
  section_id text,
  doc_id     text,
  doc_title  text,
  status     text,
  title      text,
  content    text,
  similarity float
)
language sql stable
as $$
  select
    s.section_id, s.doc_id, s.doc_title, s.status, s.title, s.content,
    1 - (s.embedding <=> query_embedding) as similarity
  from public.kb_sections s
  where include_archived or s.status = 'current'
  order by s.embedding <=> query_embedding
  limit match_count;
$$;

revoke execute on function public.match_kb_sections from public, anon, authenticated;
grant execute on function public.match_kb_sections to service_role;
