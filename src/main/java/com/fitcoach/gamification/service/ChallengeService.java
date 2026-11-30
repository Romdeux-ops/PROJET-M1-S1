package com.fitcoach.gamification.service;

import com.fitcoach.gamification.domain.ChallengeMetric;
import com.fitcoach.gamification.domain.ChallengePeriod;
import com.fitcoach.gamification.dto.ChallengeResponse;
import com.fitcoach.gamification.repository.GamificationQueries;
import com.fitcoach.gamification.repository.GamificationQueries.ChallengeDefinition;
import com.fitcoach.gamification.repository.GamificationQueries.Completion;
import com.fitcoach.gamification.repository.GamificationQueries.PeriodStats;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Defis hebdomadaires et mensuels. La progression se derive des faits de la periode en cours ; une
 * reussite est enregistree une fois pour la periode, et reste acquise meme si une seance est
 * supprimee ensuite (comme un badge).
 */
@Service
@Transactional(readOnly = true)
public class ChallengeService {

    private final GamificationQueries queries;
    private final Clock clock;

    public ChallengeService(GamificationQueries queries, Clock clock) {
        this.queries = queries;
        this.clock = clock;
    }

    /** Defis de la periode en cours avec l'avancement de l'athlete ; enregistre les reussites au passage. */
    @Transactional
    public List<ChallengeResponse> list(UUID userId) {
        evaluate(userId);
        LocalDate today = LocalDate.now(clock);
        Map<UUID, List<Completion>> completions =
                queries.completions(userId).stream().collect(Collectors.groupingBy(Completion::challengeId));
        Map<ChallengePeriod, PeriodStats> stats = statsByPeriod(userId, today);

        return queries.challenges().stream()
                .map(challenge -> {
                    LocalDate start = challenge.period().startOf(today);
                    List<Completion> done = completions.getOrDefault(challenge.id(), List.of());
                    Instant completedAt = done.stream()
                            .filter(c -> c.periodStart().equals(start))
                            .map(Completion::completedAt)
                            .findFirst()
                            .orElse(null);
                    return new ChallengeResponse(
                            challenge.code(),
                            challenge.name(),
                            challenge.description(),
                            challenge.metric(),
                            challenge.period(),
                            challenge.target(),
                            valueOf(challenge.metric(), stats.get(challenge.period())),
                            completedAt != null,
                            completedAt,
                            start,
                            challenge.period().endOf(start),
                            done.size());
                })
                .toList();
    }

    /** Enregistre les defis dont la cible est atteinte sur la periode en cours. Idempotent. */
    @Transactional
    public void evaluate(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        Map<ChallengePeriod, PeriodStats> stats = statsByPeriod(userId, today);
        for (ChallengeDefinition challenge : queries.challenges()) {
            long value = valueOf(challenge.metric(), stats.get(challenge.period()));
            if (value >= challenge.target()) {
                queries.completeIfAbsent(userId, challenge.id(), challenge.period().startOf(today));
            }
        }
    }

    private Map<ChallengePeriod, PeriodStats> statsByPeriod(UUID userId, LocalDate today) {
        ZoneId zone = clock.getZone();
        Map<ChallengePeriod, PeriodStats> stats = new EnumMap<>(ChallengePeriod.class);
        for (ChallengePeriod period : ChallengePeriod.values()) {
            LocalDate start = period.startOf(today);
            stats.put(
                    period,
                    queries.periodStats(
                            userId,
                            start.atStartOfDay(zone).toInstant(),
                            period.endOf(start).atStartOfDay(zone).toInstant(),
                            zone));
        }
        return stats;
    }

    private static long valueOf(ChallengeMetric metric, PeriodStats stats) {
        return switch (metric) {
            case SESSIONS -> stats.sessions();
            case TRAINING_DAYS -> stats.trainingDays();
            case SETS -> stats.sets();
            case VOLUME_KG -> stats.volumeKg();
        };
    }
}
