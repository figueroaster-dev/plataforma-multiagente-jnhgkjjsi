-- ============================================================
-- Cérebro Agents — Redefinição da senha provisória das contas
-- de teste (senha perdida: login retornava "senha inválida").
-- UPDATE dirigido por e-mail em auth.users: apenas
-- encrypted_password (formato bf, igual ao provisionamento
-- original das contas) e updated_at. Nada mais é alterado.
-- ============================================================

UPDATE auth.users
SET encrypted_password = crypt('87654321', gen_salt('bf')),
    updated_at = NOW()
WHERE email IN ('filipeandrp@gmail.com', 'marcelofigueroa.ia@gmail.com');
