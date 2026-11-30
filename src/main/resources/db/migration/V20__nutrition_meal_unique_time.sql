-- =============================================================================
-- V20 : Nutrition - unicite des horaires des repas
-- Un utilisateur ne peut enregistrer qu'un repas par minute.
-- =============================================================================

CREATE UNIQUE INDEX uq_meal_logs_user_minute
    ON meal_logs (
        user_id,
        date_trunc('minute', consumed_at AT TIME ZONE 'UTC')
    );