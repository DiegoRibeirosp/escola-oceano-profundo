INSERT INTO public.user_roles (user_id, role)
VALUES ('bb28bbab-1154-4a4c-afc5-ce6da95cd2c1', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;