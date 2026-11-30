package com.fitcoach.stats.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Point d'entree des autres modules vers l'activite recente d'un athlete. */
public interface AthleteActivity {

    /**
     * @param sessionsLast30Days seances realisees sur les 30 derniers jours, aujourd'hui inclus
     * @param lastSessionDate jour local de la derniere seance, null si l'athlete n'a jamais ete actif
     * @param currentStreakDays jours consecutifs d'entrainement en cours
     */
    record Snapshot(int sessionsLast30Days, LocalDate lastSessionDate, int currentStreakDays) {}

    Snapshot snapshot(UUID athleteId);

    /**
     * Progression d'un athlete sur les {@code weeks} dernieres semaines (aujourd'hui inclus), a comparer
     * a la periode de meme duree qui la precede.
     *
     * @param sessions seances realisees sur la periode
     * @param trainingDays jours distincts d'entrainement sur la periode
     * @param volumeKg volume souleve sur la periode
     * @param previousVolumeKg volume de la periode precedente, de meme duree
     * @param plannedSessions seances planifiees sur la periode
     * @param doneSessions seances planifiees terminees sur la periode
     * @param currentStreakDays jours consecutifs d'entrainement en cours
     */
    record Progress(
            int sessions,
            int trainingDays,
            BigDecimal volumeKg,
            BigDecimal previousVolumeKg,
            int plannedSessions,
            int doneSessions,
            int currentStreakDays) {}

    Progress progress(UUID athleteId, int weeks);
}
