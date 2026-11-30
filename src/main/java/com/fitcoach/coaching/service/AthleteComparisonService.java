package com.fitcoach.coaching.service;

import com.fitcoach.coaching.api.CoachRelations;
import com.fitcoach.coaching.dto.AthleteComparisonResponse;
import com.fitcoach.coaching.dto.AthleteComparisonResponse.Row;
import com.fitcoach.identity.api.UserDirectory;
import com.fitcoach.identity.api.UserSummary;
import com.fitcoach.stats.api.AthleteActivity;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Comparaison de la progression des athletes d'un coach. Reservee au coach : seuls ses athletes
 * <em>actifs</em> y figurent, un athlete n'est jamais compare a un athlete d'un autre coach.
 */
@Service
@Transactional(readOnly = true)
public class AthleteComparisonService {

    public static final int DEFAULT_WEEKS = 4;
    public static final int MAX_WEEKS = 12;

    private final CoachRelations coachRelations;
    private final UserDirectory userDirectory;
    private final AthleteActivity athleteActivity;
    private final Clock clock;

    public AthleteComparisonService(
            CoachRelations coachRelations, UserDirectory userDirectory, AthleteActivity athleteActivity, Clock clock) {
        this.coachRelations = coachRelations;
        this.userDirectory = userDirectory;
        this.athleteActivity = athleteActivity;
        this.clock = clock;
    }

    public AthleteComparisonResponse compare(UUID coachId, int requestedWeeks) {
        int weeks = Math.min(Math.max(requestedWeeks, 1), MAX_WEEKS);
        LocalDate to = LocalDate.now(clock);
        LocalDate from = to.minusDays(weeks * 7L - 1);

        List<UUID> athleteIds = coachRelations.activeAthleteIds(coachId);
        Map<UUID, UserSummary> users = userDirectory.findAllById(athleteIds);
        List<Row> rows = athleteIds.stream()
                .filter(users::containsKey)
                .map(id -> row(users.get(id), athleteActivity.progress(id, weeks)))
                .sorted(Comparator.comparing((Row row) -> row.volumeKg()).reversed()
                        .thenComparing(row -> row.athlete().lastName() + row.athlete().firstName()))
                .toList();
        return new AthleteComparisonResponse(weeks, from, to, rows);
    }

    private static Row row(UserSummary athlete, AthleteActivity.Progress progress) {
        Integer adherence = progress.plannedSessions() == 0
                ? null
                : Math.round(100f * progress.doneSessions() / progress.plannedSessions());
        return new Row(
                new AthleteComparisonResponse.Athlete(
                        athlete.id(), athlete.firstName(), athlete.lastName(), athlete.avatarUrl()),
                progress.sessions(),
                progress.trainingDays(),
                progress.volumeKg(),
                progress.previousVolumeKg(),
                progress.plannedSessions(),
                progress.doneSessions(),
                adherence,
                progress.currentStreakDays());
    }
}
