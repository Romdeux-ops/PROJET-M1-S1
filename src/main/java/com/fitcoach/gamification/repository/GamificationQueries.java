package com.fitcoach.gamification.repository;

import com.fitcoach.gamification.domain.ChallengeMetric;
import com.fitcoach.gamification.domain.ChallengePeriod;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Faits d'entrainement dont derivent badges et experience, lus directement en
 * SQL sur les tables des modules training, planning et program (lecture seule,
 * comme {@code StatsQueries}).
 */
@Repository
public class GamificationQueries {

    /** Compteurs d'un athlete ; {@code records} compte les exercices ayant un record (pas les metriques). */
    public record Counters(long sessions, long sets, long records, long doneScheduled, long programs) {}

    /** Experience d'un utilisateur, pour le classement. */
    public record XpTotal(UUID userId, long xp) {}

    /** Un defi du catalogue (lecture seule). */
    public record ChallengeDefinition(
            UUID id,
            String code,
            String name,
            String description,
            ChallengeMetric metric,
            long target,
            ChallengePeriod period) {}

    /** Faits d'entrainement d'un athlete sur une periode. */
    public record PeriodStats(long sessions, long trainingDays, long sets, long volumeKg) {}

    /** Reussite d'un defi pour une periode. */
    public record Completion(UUID challengeId, LocalDate periodStart, Instant completedAt) {}

    public static final int XP_PER_SESSION = 10;
    public static final int XP_PER_SET = 2;
    public static final int XP_PER_RECORD = 25;
    public static final int XP_PER_DONE_SCHEDULED = 15;

    private static final String XP_EXPRESSION = """
            (SELECT COUNT(*) FROM workout_sessions ws WHERE ws.athlete_id = u.id) * %d
          + (SELECT COUNT(*) FROM session_sets ss JOIN workout_sessions ws ON ws.id = ss.session_id
              WHERE ws.athlete_id = u.id) * %d
          + (SELECT COUNT(DISTINCT pr.exercise_id) FROM personal_records pr WHERE pr.athlete_id = u.id) * %d
          + (SELECT COUNT(*) FROM scheduled_sessions sc
              WHERE sc.athlete_id = u.id AND sc.status = 'DONE') * %d
            """.formatted(XP_PER_SESSION, XP_PER_SET, XP_PER_RECORD, XP_PER_DONE_SCHEDULED);

    private final JdbcClient jdbcClient;

    public GamificationQueries(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public Counters counters(UUID userId) {
        return jdbcClient.sql("""
                        SELECT
                          (SELECT COUNT(*) FROM workout_sessions WHERE athlete_id = :id) AS sessions,
                          (SELECT COUNT(*) FROM session_sets ss JOIN workout_sessions ws ON ws.id = ss.session_id
                            WHERE ws.athlete_id = :id) AS sets,
                          (SELECT COUNT(DISTINCT exercise_id) FROM personal_records WHERE athlete_id = :id) AS records,
                          (SELECT COUNT(*) FROM scheduled_sessions
                            WHERE athlete_id = :id AND status = 'DONE') AS done_scheduled,
                          (SELECT COUNT(*) FROM programs WHERE owner_id = :id) AS programs
                        """)
                .param("id", userId)
                .query(Counters.class)
                .single();
    }

    /** Jours locaux distincts d'entrainement, du plus ancien au plus recent. */
    public List<LocalDate> trainingDays(UUID userId, ZoneId zone) {
        return jdbcClient.sql("SELECT DISTINCT (ws.performed_at AT TIME ZONE :zone)::date AS day"
                        + " FROM workout_sessions ws WHERE ws.athlete_id = :id ORDER BY 1")
                .param("id", userId)
                .param("zone", zone.getId())
                .query(LocalDate.class)
                .list();
    }

    public long xpOf(UUID userId) {
        return jdbcClient.sql("SELECT " + XP_EXPRESSION + " FROM users u WHERE u.id = :id")
                .param("id", userId)
                .query(Long.class)
                .single();
    }

    /** Rang d'un athlete ayant {@code xp} points : 1 + le nombre d'athletes strictement devant lui. */
    public long rankOf(long xp) {
        return jdbcClient.sql("SELECT COUNT(*) + 1 FROM ("
                        + " SELECT " + XP_EXPRESSION + " AS xp FROM users u"
                        + " JOIN user_roles ur ON ur.user_id = u.id"
                        + " WHERE ur.role_code = 'ATHLETE') t WHERE xp > :xp")
                .param("xp", xp)
                .query(Long.class)
                .single();
    }

    /** Les {@code limit} athletes ayant le plus d'experience (au moins 1 point), ex aequo departages par identifiant. */
    public List<XpTotal> topXp(int limit) {
        return jdbcClient.sql("SELECT id AS user_id, xp FROM ("
                        + " SELECT u.id, " + XP_EXPRESSION + " AS xp FROM users u"
                        + " JOIN user_roles ur ON ur.user_id = u.id"
                        + " WHERE ur.role_code = 'ATHLETE') t"
                        + " WHERE xp > 0 ORDER BY xp DESC, id LIMIT :limit")
                .param("limit", limit)
                .query(XpTotal.class)
                .list();
    }

    public List<ChallengeDefinition> challenges() {
        return jdbcClient.sql("SELECT id, code, name, description, metric, target, period"
                        + " FROM challenges ORDER BY position")
                .query(ChallengeDefinition.class)
                .list();
    }

    /** Faits de l'athlete sur {@code [from, to[}, jours comptes au fuseau {@code zone}. */
    public PeriodStats periodStats(UUID userId, Instant from, Instant to, ZoneId zone) {
        return jdbcClient.sql("""
                        SELECT
                          (SELECT COUNT(*) FROM workout_sessions
                            WHERE athlete_id = :id AND performed_at >= :from AND performed_at < :to) AS sessions,
                          (SELECT COUNT(DISTINCT (performed_at AT TIME ZONE :zone)::date) FROM workout_sessions
                            WHERE athlete_id = :id AND performed_at >= :from AND performed_at < :to) AS training_days,
                          (SELECT COUNT(*) FROM session_sets ss JOIN workout_sessions ws ON ws.id = ss.session_id
                            WHERE ws.athlete_id = :id AND ws.performed_at >= :from AND ws.performed_at < :to) AS sets,
                          (SELECT FLOOR(COALESCE(SUM(ss.weight_kg * ss.reps), 0))::bigint
                            FROM session_sets ss JOIN workout_sessions ws ON ws.id = ss.session_id
                            WHERE ws.athlete_id = :id AND ws.performed_at >= :from AND ws.performed_at < :to) AS volume_kg
                        """)
                .param("id", userId)
                .param("from", OffsetDateTime.ofInstant(from, ZoneOffset.UTC))
                .param("to", OffsetDateTime.ofInstant(to, ZoneOffset.UTC))
                .param("zone", zone.getId())
                .query(PeriodStats.class)
                .single();
    }

    public List<Completion> completions(UUID userId) {
        return jdbcClient.sql("SELECT challenge_id, period_start, completed_at"
                        + " FROM user_challenge_completions WHERE user_id = :id")
                .param("id", userId)
                .query(Completion.class)
                .list();
    }

    /** Enregistre la reussite d'un defi pour une periode ; sans effet si elle l'est deja. */
    public void completeIfAbsent(UUID userId, UUID challengeId, LocalDate periodStart) {
        jdbcClient.sql("INSERT INTO user_challenge_completions (user_id, challenge_id, period_start)"
                        + " VALUES (:user, :challenge, :start) ON CONFLICT DO NOTHING")
                .param("user", userId)
                .param("challenge", challengeId)
                .param("start", periodStart)
                .update();
    }
}
