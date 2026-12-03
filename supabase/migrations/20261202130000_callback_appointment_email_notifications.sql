
BEGIN;

CREATE OR REPLACE FUNCTION public.phase9_notify_callback_appointment_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_record jsonb := to_jsonb(NEW);
  v_customer uuid;
  v_admin uuid;
  v_id text;
  v_reference text;
  v_event text;
  v_title text;
  v_body text;
  v_entity text;
  v_event_key text;
BEGIN
  v_id := coalesce(v_record->>'id', v_record->>'reference', 'unknown');
  v_reference := coalesce(v_record->>'reference', v_id);

  -- Identify the authenticated customer, if this is a customer submission.
  v_customer := nullif(v_record->>'customer_auth_id', '')::uuid;

  IF TG_TABLE_NAME = 'callback_requests' THEN
    v_event := 'callback_requested';
    v_title := 'Callback request received';
    v_body := 'Your callback request ' || v_reference || ' has been received.';
    v_entity := 'callback';
  ELSE
    v_event := 'appointment_requested';
    v_title := 'Appointment request received';
    v_body := 'Your appointment request ' || v_reference || ' has been received.';
    v_entity := 'appointment';
  END IF;

  v_event_key := TG_TABLE_NAME || ':' || v_id || ':' || v_event;

  -- Customer in-app notification and email queue.
  IF v_customer IS NOT NULL THEN
    PERFORM public.phase9_enqueue_notification(
      v_customer,
      v_event_key || ':customer',
      v_event,
      v_title,
      v_body,
      v_entity,
      v_id,
      CASE
        WHEN TG_TABLE_NAME = 'appointments'
          THEN '/dashboard/appointments'
        ELSE '/dashboard/callbacks'
      END,
      '{}'::jsonb
    );
  END IF;

  -- Notify the existing admin account(s), without creating staff profiles.
  FOR v_admin IN
    SELECT DISTINCT ur.user_id
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE lower(r.key) IN ('admin', 'owner')
  LOOP
    PERFORM public.phase9_enqueue_notification(
      v_admin,
      v_event_key || ':admin:' || v_admin::text,
      CASE
        WHEN TG_TABLE_NAME = 'appointments'
          THEN 'admin_appointment_requested'
        ELSE 'admin_callback_requested'
      END,
      CASE
        WHEN TG_TABLE_NAME = 'appointments'
          THEN 'New appointment request'
        ELSE 'New callback request'
      END,
      CASE
        WHEN TG_TABLE_NAME = 'appointments'
          THEN 'Appointment ' || v_reference || ' requires attention.'
        ELSE 'Callback ' || v_reference || ' requires attention.'
      END,
      v_entity,
      v_id,
      '/admin',
      '{}'::jsonb
    );
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION
  public.phase9_notify_callback_appointment_request()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS phase9_callback_request_email
ON public.callback_requests;

CREATE TRIGGER phase9_callback_request_email
AFTER INSERT ON public.callback_requests
FOR EACH ROW
EXECUTE FUNCTION public.phase9_notify_callback_appointment_request();

DROP TRIGGER IF EXISTS phase9_appointment_request_email
ON public.appointments;

CREATE TRIGGER phase9_appointment_request_email
AFTER INSERT ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.phase9_notify_callback_appointment_request();

COMMIT;
