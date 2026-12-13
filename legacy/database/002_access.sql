BEGIN;
CREATE TABLE yarnos.account (
    login text PRIMARY KEY,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('owner','helper','worker')),
    unit_code text REFERENCES yarnos.unit(code),
    enabled boolean NOT NULL DEFAULT true,
    language text NOT NULL CHECK (language IN ('en','hi','mr')),
    CHECK ((role = 'owner') = (unit_code IS NULL))
);
CREATE UNIQUE INDEX one_owner ON yarnos.account(role) WHERE role = 'owner';

CREATE TABLE yarnos.device (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    login text NOT NULL REFERENCES yarnos.account,
    key_hash text NOT NULL,
    label text NOT NULL,
    state text NOT NULL CHECK (state IN ('pending','approved','revoked')),
    UNIQUE(login, key_hash)
);
CREATE TABLE yarnos.access_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    actor text NOT NULL,
    action text NOT NULL,
    target text NOT NULL,
    device text NOT NULL
);
CREATE TABLE yarnos.login_session (
    token_hash text PRIMARY KEY,
    device_id uuid NOT NULL REFERENCES yarnos.device,
    expires timestamptz NOT NULL
);
COMMIT;
