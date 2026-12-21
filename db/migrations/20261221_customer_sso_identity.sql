-- Additive SSO identity fields. Existing customer rows, email addresses,
-- password hashes, and service requests are preserved.
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS phone_e164 text NULL,
  ADD COLUMN IF NOT EXISTS lumbwa_customer_id uuid NULL;

-- OTP-only customers do not need a local email/password credential.
-- Existing credentials remain untouched.
ALTER TABLE public.customers
  ALTER COLUMN email DROP NOT NULL,
  ALTER COLUMN password_hash DROP NOT NULL;

-- Normalize existing Tanzanian phone formats for safe account linking.
UPDATE public.customers
SET phone_e164 = CASE
  WHEN regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') ~ '^0[0-9]{9}$'
    THEN '255' || substr(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), 2)
  WHEN regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') ~ '^255[0-9]{9}$'
    THEN regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g')
  WHEN regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') ~ '^[0-9]{9}$'
    THEN '255' || regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g')
  ELSE NULL
END
WHERE phone_e164 IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_e164_unique
  ON public.customers (phone_e164)
  WHERE phone_e164 IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS customers_lumbwa_customer_id_unique
  ON public.customers (lumbwa_customer_id)
  WHERE lumbwa_customer_id IS NOT NULL;
