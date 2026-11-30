package com.fitcoach.recovery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Une donnee tres ancienne ne doit ni etre acceptee ni declencher des milliers de recalculs : une nuit
 * datee de 1950 provoquait le recalcul d'environ 27 000 jours pendant la requete HTTP.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecoveryLimitsTests {

    /** Fenetre du profil de test (application-test.yml). */
    @Value("${fitcoach.recovery.max-history-days}")
    private int window;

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

    private Map<String, Object> night(int daysAgo) {
        Instant wake = Instant.now().minus(daysAgo, ChronoUnit.DAYS).minus(1, ChronoUnit.HOURS);
        return Map.of(
                "bedtime", wake.minus(8, ChronoUnit.HOURS).toString(),
                "wakeTime", wake.toString(),
                "awakeMinutes", 10,
                "sleepQuality", 7,
                "nightAwakenings", 0);
    }

    private Map<String, Object> checkin(LocalDate date) {
        return Map.of(
                "checkinDate", date.toString(),
                "energyLevel", 6,
                "fatigueLevel", 4,
                "stressLevel", 3,
                "muscleSoreness", 2);
    }

    private long assessmentCount() {
        Long count = jdbc.queryForObject(
                "SELECT count(*) FROM recovery_assessments WHERE user_id = ?", Long.class, athlete.id());
        return count == null ? 0 : count;
    }

    @Test
    void aNightFromThe1950sIsRefused() throws Exception {
        Instant wake = Instant.parse("1950-06-01T07:00:00Z");
        Map<String, Object> body = Map.of(
                "bedtime", wake.minus(8, ChronoUnit.HOURS).toString(),
                "wakeTime", wake.toString(),
                "sleepQuality", 7);

        api.post(athlete, "/api/recovery/sleep", body).andExpect(status().isBadRequest());

        assertThat(assessmentCount()).isZero();
    }

    @Test
    void aNightOlderThanTheWindowIsRefusedButOneJustInsideIsAccepted() throws Exception {
        api.post(athlete, "/api/recovery/sleep", night(window + 30)).andExpect(status().isBadRequest());

        api.post(athlete, "/api/recovery/sleep", night(window - 2)).andExpect(status().isCreated());
    }

    @Test
    void aNightJustInsideTheWindowNeverTriggersMoreCalculationsThanTheWindow() throws Exception {
        api.post(athlete, "/api/recovery/sleep", night(window - 1)).andExpect(status().isCreated());

        assertThat(assessmentCount()).isLessThanOrEqualTo(window + 2);
    }

    @Test
    void aVeryOldWorkoutCannotTriggerAHugeRecalculation() throws Exception {
        String sessionId = api.json(api.post(
                                athlete,
                                "/api/training/sessions",
                                Map.of("title", "Ancienne", "performedAt", "1950-06-01T10:00:00Z", "durationMinutes", 30))
                        .andExpect(status().isCreated()))
                .get("id")
                .asText();

        api.put(athlete, "/api/recovery/training/workouts/" + sessionId + "/details", Map.of("sessionRpe", 7.5));

        // Sans plafond : environ 27 000 evaluations pour cette seule requete.
        assertThat(assessmentCount()).isLessThanOrEqualTo(window + 2);
    }

    @Test
    void aCheckinOlderThanTheWindowIsRefused() throws Exception {
        Map<String, Object> recent = checkin(LocalDate.now());
        api.put(athlete, "/api/recovery/checkins", recent).andExpect(status().isOk());

        api.put(athlete, "/api/recovery/checkins", checkin(LocalDate.of(1950, 6, 1))).andExpect(status().isBadRequest());
        api.put(athlete, "/api/recovery/checkins", checkin(LocalDate.now().minusDays(window + 5L)))
                .andExpect(status().isBadRequest());
    }
}
