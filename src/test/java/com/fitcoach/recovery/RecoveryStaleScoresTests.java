package com.fitcoach.recovery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Les scores de recuperation dependent du carnet et du poids : ils doivent suivre ces modifications sans
 * attendre un clic sur « Actualiser », et sans bloquer la requete qui les provoque.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecoveryStaleScoresTests {

    private static final Duration PATIENCE = Duration.ofSeconds(15);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ApiClient api;
    private Registered athlete;

    @BeforeEach
    void setUp() throws Exception {
        api = new ApiClient(mockMvc);
        athlete = api.register("ATHLETE");
    }

    private String sessionToday(int minutes) throws Exception {
        String id = api.createSession(athlete, Instant.now().minus(10, ChronoUnit.MINUTES), minutes);
        api.put(athlete, "/api/recovery/training/workouts/" + id + "/details", Map.of("sessionRpe", 7.0))
                .andExpect(status().isOk());
        return id;
    }

    private double todaysTrainingLoad() throws Exception {
        return api.json(api.get(athlete, "/api/recovery/assessments/today").andExpect(status().isOk()))
                .get("trainingLoad")
                .asDouble();
    }

    private Instant lastCalculation() {
        Timestamp last = jdbc.queryForObject(
                "SELECT max(calculated_at) FROM recovery_assessments WHERE user_id = ?", Timestamp.class, athlete.id());
        return last == null ? Instant.EPOCH : last.toInstant();
    }

    @Test
    void changingASessionUpdatesTheScoresWithoutAClick() throws Exception {
        String id = sessionToday(30);
        double before = todaysTrainingLoad();
        assertThat(before).isPositive();

        api.put(
                        athlete,
                        "/api/training/sessions/" + id,
                        Map.of(
                                "title",
                                "Longue",
                                "performedAt",
                                Instant.now().minus(10, ChronoUnit.MINUTES).toString(),
                                "durationMinutes",
                                90))
                .andExpect(status().isOk());

        await().atMost(PATIENCE).untilAsserted(() -> assertThat(todaysTrainingLoad()).isGreaterThan(before));
    }

    @Test
    void deletingASessionRemovesItsLoadFromTheScores() throws Exception {
        String id = sessionToday(45);
        assertThat(todaysTrainingLoad()).isPositive();

        api.delete(athlete, "/api/training/sessions/" + id).andExpect(status().isNoContent());

        await().atMost(PATIENCE).untilAsserted(() -> assertThat(todaysTrainingLoad()).isZero());
    }

    @Test
    void savingTheBodyWeightTriggersARecalculation() throws Exception {
        sessionToday(30);
        Instant before = lastCalculation();

        api.put(athlete, "/api/users/me/profile/weight/" + LocalDate.now(), Map.of("weightKg", 72.5))
                .andExpect(status().isOk());

        await().atMost(PATIENCE).untilAsserted(() -> assertThat(lastCalculation()).isAfter(before));
    }

    @Test
    void manySetsInARowDoNotBlockTheRequestsAndEndConsistent() throws Exception {
        String id = sessionToday(30);
        String exercise = api.createExercise(api.register("COACH"));

        long started = System.nanoTime();
        for (int i = 1; i <= 6; i++) {
            api.addSet(athlete, id, exercise, 8, "60");
        }
        long elapsedMs = (System.nanoTime() - started) / 1_000_000;

        // Le recalcul est en arriere-plan : six ajouts de series ne paient pas six recalculs.
        assertThat(elapsedMs).isLessThan(8_000);
        Instant afterSets = lastCalculation();
        await().atMost(PATIENCE).untilAsserted(() -> assertThat(todaysTrainingLoad()).isPositive());
        assertThat(lastCalculation()).isAfterOrEqualTo(afterSets);
    }

    @Test
    void aVeryOldSessionNeverTriggersAHugeBackgroundRecalculation() throws Exception {
        String id = api.json(api.post(
                                athlete,
                                "/api/training/sessions",
                                Map.of("title", "Ancienne", "performedAt", "1950-06-01T10:00:00Z", "durationMinutes", 30))
                        .andExpect(status().isCreated()))
                .get("id")
                .asText();
        api.delete(athlete, "/api/training/sessions/" + id).andExpect(status().isNoContent());

        // Laisse passer le delai de regroupement : sans plafond, ~27 000 jours seraient recalcules.
        Thread.sleep(1_000);
        Long count = jdbc.queryForObject(
                "SELECT count(*) FROM recovery_assessments WHERE user_id = ?", Long.class, athlete.id());
        assertThat(count).isLessThanOrEqualTo(12);
    }
}
