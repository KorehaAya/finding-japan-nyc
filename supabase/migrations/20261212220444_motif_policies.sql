-- Split the admin "for all" policy on stamp_motifs so SELECT has one policy (advisor: multiple permissive policies).
drop policy "motifs: admin write" on public.stamp_motifs;
create policy "motifs: admin insert" on public.stamp_motifs
  for insert to authenticated with check ((select private.is_admin()));
create policy "motifs: admin update" on public.stamp_motifs
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "motifs: admin delete" on public.stamp_motifs
  for delete to authenticated using ((select private.is_admin()));
