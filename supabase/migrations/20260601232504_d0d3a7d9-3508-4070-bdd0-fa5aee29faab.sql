REVOKE EXECUTE ON FUNCTION public.set_project_owner() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_unowned_projects() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_unowned_projects() TO authenticated;