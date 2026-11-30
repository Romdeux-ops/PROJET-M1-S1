package com.fitcoach.gamification.dto;

import com.fitcoach.gamification.domain.ChallengeMetric;
import com.fitcoach.gamification.domain.ChallengePeriod;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Un defi et l'avancement de l'athlete sur la periode en cours.
 *
 * @param progress valeur atteinte sur la periode (peut depasser {@code target})
 * @param periodEnd premier jour de la periode suivante (borne exclusive)
 * @param timesCompleted nombre de periodes ou ce defi a deja ete reussi
 */
public record ChallengeResponse(
        String code,
        String name,
        String description,
        ChallengeMetric metric,
        ChallengePeriod period,
        long target,
        long progress,
        boolean completed,
        Instant completedAt,
        LocalDate periodStart,
        LocalDate periodEnd,
        long timesCompleted) {}
