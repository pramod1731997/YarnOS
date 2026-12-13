BEGIN;
CREATE SCHEMA IF NOT EXISTS yarnos;
CREATE TABLE yarnos.unit (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text NOT NULL UNIQUE CHECK (code ~ '^U[0-9]{2,}$'),
    name text NOT NULL CHECK (length(trim(name)) > 0)
);
CREATE TABLE yarnos.company (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(trim(name)) > 0)
);
CREATE TABLE yarnos.machine (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    spindle_count integer NOT NULL CHECK (spindle_count > 0)
);
CREATE TABLE yarnos.machine_placement (
    machine_id uuid NOT NULL REFERENCES yarnos.machine,
    unit_id uuid NOT NULL REFERENCES yarnos.unit,
    number integer NOT NULL CHECK (number > 0),
    placed_at timestamptz NOT NULL,
    removed_at timestamptz CHECK (removed_at > placed_at),
    PRIMARY KEY (machine_id, placed_at)
);
CREATE UNIQUE INDEX current_unit_number ON yarnos.machine_placement (unit_id, number) WHERE removed_at IS NULL;
CREATE UNIQUE INDEX current_machine ON yarnos.machine_placement (machine_id) WHERE removed_at IS NULL;
CREATE TABLE yarnos.motor (
    machine_id uuid NOT NULL REFERENCES yarnos.machine,
    side text NOT NULL CHECK (side IN ('A','B')),
    PRIMARY KEY (machine_id, side)
);
COMMIT;
