create extension if not exists pg_cron with schema extensions;

select cron.unschedule(jobid)
from cron.job
where jobname = 'purge-completed-orders-after-three-days';

drop function if exists public.purge_expired_completed_orders();
