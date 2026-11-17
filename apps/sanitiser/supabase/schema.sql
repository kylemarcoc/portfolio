-- Run once in the Supabase SQL editor. This app uses only a server-side
-- service-role key; anonymous and authenticated clients cannot access these rows.
create table if not exists public.sanitiser_sessions (
  id uuid primary key, token_hash text not null, mode text not null check (mode in ('anonymisation','redaction')),
  created_at bigint not null, expires_at bigint not null, document_id uuid,
  review_json text not null default '{}', revision integer not null default 0,
  approved_revision integer
);
create table if not exists public.sanitiser_documents (
  id uuid primary key, session_id uuid not null references public.sanitiser_sessions(id) on delete cascade,
  filename text not null, size integer not null check (size > 0 and size <= 20971520),
  source_path text not null
);
create table if not exists public.sanitiser_jobs (
  id uuid primary key, session_id uuid not null references public.sanitiser_sessions(id) on delete cascade,
  document_id uuid not null references public.sanitiser_documents(id) on delete cascade,
  kind text not null check (kind in ('analysis','export')),
  status text not null check (status in ('queued','processing','completed','failed')),
  input_json text not null, result_json text, error text,
  created_at bigint not null, updated_at bigint not null
);
create index if not exists sanitiser_jobs_session_created on public.sanitiser_jobs(session_id, created_at desc);
create index if not exists sanitiser_sessions_expiry on public.sanitiser_sessions(expires_at);
alter table public.sanitiser_sessions enable row level security;
alter table public.sanitiser_documents enable row level security;
alter table public.sanitiser_jobs enable row level security;
revoke all on public.sanitiser_sessions, public.sanitiser_documents, public.sanitiser_jobs from anon, authenticated;
grant all on public.sanitiser_sessions, public.sanitiser_documents, public.sanitiser_jobs to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sanitiser-private', 'sanitiser-private', false, 20971520, array['application/pdf','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- All state transitions lock the owning session. Concurrent requests, job
-- retries, rescan completions, and deletion cannot bypass approval/revision checks.
create or replace function public.sanitiser_mutate(operation text, session_id uuid, input jsonb default '{}')
returns jsonb language plpgsql set search_path = '' as $$
declare
  s public.sanitiser_sessions%rowtype;
  j public.sanitiser_jobs%rowtype;
  a public.sanitiser_jobs%rowtype;
  doc public.sanitiser_documents%rowtype;
  now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  job_id uuid;
  findings jsonb;
  item jsonb;
  reviews jsonb := '{}';
  result jsonb;
begin
  select * into s from public.sanitiser_sessions where id = session_id for update;
  if operation = 'purge_expired' then
    if not found or s.expires_at > now_ms then return 'false'; end if;
  elsif not found or s.expires_at <= now_ms then
    return jsonb_build_object('error','Session expired. Start a new session.','status',401);
  end if;
  if operation = 'touch' then
    update public.sanitiser_sessions set expires_at = now_ms + 3600000 where id = s.id;
    return 'true';
  elsif operation in ('delete_session','purge_expired') then
    -- Retain only a non-secret cleanup tombstone, not document content or reviews.
    delete from public.sanitiser_documents where sanitiser_documents.session_id = s.id;
    update public.sanitiser_sessions set expires_at = least(expires_at,now_ms),
      token_hash = '', document_id = null, review_json = '{}', revision = 0,
      approved_revision = null where id = s.id;
    return jsonb_build_object('deleted',true);
  elsif operation = 'reserve_upload' then
    if s.document_id is not null then
      return jsonb_build_object('error','This session already has a PDF. Remove it before uploading.','status',409);
    end if;
    insert into public.sanitiser_documents(id, session_id, filename, size, source_path)
      values ((input->>'id')::uuid, s.id, input->>'filename', (input->>'size')::integer, input->>'path');
    update public.sanitiser_sessions set document_id = (input->>'id')::uuid,
      review_json = '{}', revision = 0, approved_revision = null where id = s.id;
    return input;
  elsif operation = 'remove_document' then
    if exists(select 1 from public.sanitiser_jobs where document_id = s.document_id and status in ('queued','processing')) then
      return jsonb_build_object('error','Wait for PDF processing to finish before removing this document.','status',409);
    end if;
    delete from public.sanitiser_documents where id = s.document_id;
    update public.sanitiser_sessions set document_id = null, review_json = '{}',
      revision = 0, approved_revision = null where id = s.id;
    return jsonb_build_object('deleted',true);
  end if;

  select * into doc from public.sanitiser_documents where id = s.document_id and sanitiser_documents.session_id = s.id;
  if not found then return jsonb_build_object('error','Upload a PDF before continuing.','status',409); end if;
  select * into a from public.sanitiser_jobs where sanitiser_jobs.session_id = s.id
    and document_id = doc.id and kind = 'analysis' and status = 'completed' order by created_at desc limit 1;

  if operation in ('start_analysis','start_export') then
    select * into j from public.sanitiser_jobs where sanitiser_jobs.session_id = s.id
      and document_id = doc.id and status in ('queued','processing') order by created_at desc limit 1;
    if found then
      if j.kind = (case when operation = 'start_analysis' then 'analysis' else 'export' end) then
        return jsonb_build_object('jobId',j.id,'status',j.status);
      end if;
      return jsonb_build_object('error','Wait for PDF processing to finish.','status',409);
    end if;
    if operation = 'start_export' then
      if input->>'confirmed' is distinct from 'true' or (input->>'revision')::integer is distinct from s.revision then
        return jsonb_build_object('error','Review the current findings and confirm them before continuing.','status',409);
      end if;
      if a.id is null then return jsonb_build_object('error','Wait for analysis before approving.','status',409); end if;
      select * into j from public.sanitiser_jobs where sanitiser_jobs.session_id = s.id and document_id = doc.id
        and kind = 'export' and status <> 'failed' and (input_json::jsonb->>'revision')::integer = s.revision
        order by created_at desc limit 1;
      if found and s.approved_revision = s.revision then
        return jsonb_build_object('jobId',j.id,'status',j.status);
      end if;
      select coalesce(jsonb_agg(f || coalesce(s.review_json::jsonb->(f->>'id'),'{}')), '[]')
        into findings from jsonb_array_elements(a.result_json::jsonb->'findings') f;
      update public.sanitiser_sessions set approved_revision = revision where id = s.id;
    end if;
    job_id := (input->>'jobId')::uuid;
    insert into public.sanitiser_jobs(id,session_id,document_id,kind,status,input_json,created_at,updated_at)
      values(job_id,s.id,doc.id,case when operation = 'start_analysis' then 'analysis' else 'export' end,'queued',
        jsonb_build_object('mode',s.mode,'filename',doc.filename,'revision',s.revision,'findings',findings)::text, now_ms,now_ms);
    return jsonb_build_object('jobId',job_id,'status','queued');
  elsif operation = 'save_review' then
    if (input->>'revision')::integer is distinct from s.revision or s.approved_revision is not null or a.id is null
      or exists(select 1 from public.sanitiser_jobs where document_id = doc.id and status in ('queued','processing')) then
      return jsonb_build_object('error','The review changed or was approved. Refresh the findings before saving.','status',409);
    end if;
    if jsonb_typeof(input->'findings') is distinct from 'array'
      or jsonb_array_length(input->'findings') <> jsonb_array_length(a.result_json::jsonb->'findings') then
      return jsonb_build_object('error','The findings changed. Rescan before saving.','status',409);
    end if;
    for item in select * from jsonb_array_elements(input->'findings') loop
      if item->>'id' is null or reviews ? (item->>'id')
        or not exists(select 1 from jsonb_array_elements(a.result_json::jsonb->'findings') f where f->>'id' = item->>'id')
        or item->>'status' is null
        or item->>'status' not in ('selected','unselected','excluded')
        or item->>'replacement' is null
        or length(trim(item->>'replacement')) not between 1 and 120 then
        return jsonb_build_object('error','Each finding needs a saved value and review status.','status',400);
      end if;
      reviews := reviews || jsonb_build_object(item->>'id',
        jsonb_build_object('replacement',trim(item->>'replacement'),'status',item->>'status'));
    end loop;
    update public.sanitiser_sessions set review_json = reviews::text, revision = revision + 1,
      approved_revision = null where id = s.id;
    return jsonb_build_object('revision',s.revision + 1);
  elsif operation in ('begin_job','complete_job','fail_job') then
    select * into j from public.sanitiser_jobs where id = (input->>'jobId')::uuid
      and sanitiser_jobs.session_id = s.id and document_id = doc.id;
    if not found then return jsonb_build_object('error','The document was removed.','status',410); end if;
    if j.status = 'completed' then return jsonb_build_object('completed',true); end if;
    if operation = 'fail_job' then
      update public.sanitiser_jobs set status = 'failed', error = 'PDF processing failed. Please retry.',
        updated_at = now_ms where id = j.id;
      return 'true';
    end if;
    if (j.input_json::jsonb->>'revision')::integer <> s.revision
      or (j.kind = 'export' and s.approved_revision is distinct from s.revision) then
      return jsonb_build_object('error','This job was superseded. Rescan the PDF.','status',409);
    end if;
    if operation = 'begin_job' then
      update public.sanitiser_jobs set status = 'processing', error = null, updated_at = now_ms where id = j.id;
      return to_jsonb(j) || jsonb_build_object('document',to_jsonb(doc),'reviews',s.review_json::jsonb);
    end if;
    result := input->'result';
    if j.kind = 'analysis' then
      update public.sanitiser_sessions set revision = revision + 1, approved_revision = null where id = s.id;
    end if;
    update public.sanitiser_jobs set status = 'completed', result_json = result::text, error = null, updated_at = now_ms where id = j.id;
    return jsonb_build_object('completed',true);
  end if;
  raise exception 'Unknown sanitiser operation';
end;
$$;
revoke all on function public.sanitiser_mutate(text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.sanitiser_mutate(text,uuid,jsonb) to service_role;

