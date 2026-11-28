-- =============================================================================
-- V19 : defis de la gamification
--
-- Un defi fixe une cible sur une periode (semaine ou mois civil) : « 3 seances »,
-- « 5 000 kg de volume »... La progression se derive des faits d'entrainement de la
-- periode (comme l'experience) ; seule la reussite est stockee, par periode, pour
-- qu'un defi reussi le reste meme si une seance est supprimee ensuite.
-- =============================================================================

CREATE TABLE challenges (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        text NOT NULL UNIQUE,
    name        text NOT NULL,
    description text NOT NULL,
    metric      text NOT NULL CHECK (metric IN ('SESSIONS', 'TRAINING_DAYS', 'SETS', 'VOLUME_KG')),
    target      int  NOT NULL CHECK (target >= 1),
    period      text NOT NULL CHECK (period IN ('WEEK', 'MONTH')),
    position    int  NOT NULL UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_challenge_completions (
    user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    challenge_id uuid NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
    -- Premier jour (lundi ou 1er du mois) de la periode reussie.
    period_start date NOT NULL,
    completed_at timestamptz NOT NULL DEFAULT now(),

    PRIMARY KEY (user_id, challenge_id, period_start)
);

CREATE INDEX idx_challenge_completions_user ON user_challenge_completions (user_id);

INSERT INTO challenges (code, name, description, metric, target, period, position) VALUES
    ('WEEK_3_SESSIONS', 'Trois dans la semaine', 'Enregistrer 3 seances cette semaine.',            'SESSIONS',      3,     'WEEK',  1),
    ('WEEK_4_DAYS',     'Quatre jours actifs',   'S''entrainer 4 jours differents cette semaine.',   'TRAINING_DAYS', 4,     'WEEK',  2),
    ('WEEK_40_SETS',    'Quarante series',       'Realiser 40 series cette semaine.',                'SETS',          40,    'WEEK',  3),
    ('WEEK_5T',         'Cinq tonnes',           'Soulever 5 000 kg de volume cette semaine.',       'VOLUME_KG',     5000,  'WEEK',  4),
    ('MONTH_12_SESSIONS', 'Douze seances',       'Enregistrer 12 seances ce mois-ci.',               'SESSIONS',      12,    'MONTH', 5),
    ('MONTH_25T',       'Vingt-cinq tonnes',     'Soulever 25 000 kg de volume ce mois-ci.',         'VOLUME_KG',     25000, 'MONTH', 6);
