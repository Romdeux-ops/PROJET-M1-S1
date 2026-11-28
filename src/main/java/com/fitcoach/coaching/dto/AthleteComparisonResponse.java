package com.fitcoach.coaching.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Progression comparee des athletes actifs d'un coach sur les {@code weeks} dernieres semaines.
 *
 * @param from premier jour de la periode
 * @param to dernier jour de la periode (aujourd'hui)
 */
public record AthleteComparisonResponse(int weeks, LocalDate from, LocalDate to, List<Row> athletes) {

    /** Identite minimale : la comparaison n'a pas besoin de l'e-mail de l'athlete. */
    public record Athlete(UUID id, String firstName, String lastName, String avatarUrl) {}

    /**
     * @param previousVolumeKg volume de la periode precedente, de meme duree, pour la tendance
     * @param adherencePercent seances planifiees terminees / planifiees ; null sans seance planifiee
     */
    public record Row(
            Athlete athlete,
            int sessions,
            int trainingDays,
            BigDecimal volumeKg,
            BigDecimal previousVolumeKg,
            int plannedSessions,
            int doneSessions,
            Integer adherencePercent,
            int currentStreakDays) {}
}
