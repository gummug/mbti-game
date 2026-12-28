-- 플레이 나침반 v1.0.0 | Supabase SQL Editor에서 실행할 초기 스키마입니다.
-- 현재 웹은 localStorage만 씁니다. SQL 실행 이후의 인증과 전송 코드는 연결 작업에서 추가합니다.
-- 회차를 장기간 보관할 때는 학생과 상담자에게 보관 범위와 삭제 방법을 먼저 알려 주세요.

begin;

-- 화면에서 만든 회차 UUID를 그대로 쓰면 같은 회차를 두 번 보낼 때도 중복을 감지합니다.
-- 응답 원문 대신 화면에 보여 주는 결과를 snapshot에 저장합니다.
create table if not exists public.play_compass_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  run_number integer not null check (run_number > 0),
  completed_at timestamptz not null default now(),
  questionnaire_version text not null check (char_length(questionnaire_version) between 1 and 24),
  type_code text not null check (type_code ~ '^[EIX][SNX][TFX][JPX]$'),
  snapshot jsonb not null,
  constraint play_compass_snapshot_check check (
    coalesce(jsonb_typeof(snapshot) = 'object'
      and jsonb_typeof(snapshot -> 'axes') = 'object'
      and jsonb_typeof(snapshot -> 'choices') = 'array'
      and jsonb_typeof(snapshot -> 'genres') = 'array'
      and jsonb_typeof(snapshot -> 'recommendations') = 'array'
      and jsonb_typeof(snapshot -> 'topTags') = 'array'
      and snapshot ->> 'mode' in ('solo', 'coop', 'pvp', 'any')
      and pg_column_size(snapshot) <= 65536, false)
  )
);

-- 사용자별 목록에서 완료 시간이 최신인 회차부터 읽습니다.
create index if not exists play_compass_runs_recent_idx
  on public.play_compass_runs (user_id, completed_at desc, id);

alter table public.play_compass_runs enable row level security;
revoke all on public.play_compass_runs from public, anon, authenticated;
grant select, insert, delete on public.play_compass_runs to authenticated;

-- 세션이 있는 본인만 조회·추가·삭제할 수 있습니다. 완료된 회차는 읽기용으로 남깁니다.
drop policy if exists play_compass_select_own on public.play_compass_runs;
create policy play_compass_select_own on public.play_compass_runs
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists play_compass_insert_own on public.play_compass_runs;
create policy play_compass_insert_own on public.play_compass_runs
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists play_compass_delete_own on public.play_compass_runs;
create policy play_compass_delete_own on public.play_compass_runs
  for delete to authenticated using (user_id = (select auth.uid()));

comment on table public.play_compass_runs is '플레이 나침반에서 완료한 검사 회차';
comment on column public.play_compass_runs.snapshot is '회차 당시의 성향 점수, 게임 선택, 장르, 추천 게임 스냅샷';

commit;
