package com.fitcoach.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fitcoach.gamification.domain.ChallengePeriod;
import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Defis de la semaine et du mois : la progression se derive des seances, la reussite est acquise. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ChallengeTests {

    private static final String CHALLENGES = "/api/gamification/challenges";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ApiClient api;
    private Registered athlete;
    private String exerciseId;

    @BeforeEach
    void setUp() throws Exception {
        api = new ApiClient(mockMvc);
        athlete = api.register("ATHLETE");
        exerciseId = api.createExercise(api.register("COACH"));
    }

    private JsonNode challenge(String code) throws Exception {
        for (JsonNode node : api.json(api.get(athlete, CHALLENGES).andExpect(status().isOk()))) {
            if (code.equals(node.get("code").asText())) {
                return node;
            }
        }
        throw new AssertionError("defi introuvable : " + code);
    }

    private String session(int minutesAgo) throws Exception {
        return api.createSession(athlete, Instant.now().minus(minutesAgo, ChronoUnit.MINUTES), 30);
    }

    @Test
    void aNewAthleteSeesEveryChallengeAtZero() throws Exception {
        JsonNode all = api.json(api.get(athlete, CHALLENGES).andExpect(status().isOk()));

        assertThat(all).hasSize(6);
        for (JsonNode node : all) {
            assertThat(node.get("progress").asLong()).isZero();
            assertThat(node.get("completed").asBoolean()).isFalse();
            assertThat(node.get("completedAt").isNull()).isTrue();
            assertThat(node.get("timesCompleted").asLong()).isZero();
        }
        assertThat(all.get(0).get("code").asText()).isEqualTo("WEEK_3_SESSIONS");
    }

    @Test
    void progressFollowsTheSessionsOfThePeriodWithoutCompletingEarly() throws Exception {
        session(2);
        session(3);

        JsonNode week = challenge("WEEK_3_SESSIONS");
        assertThat(week.get("progress").asLong()).isEqualTo(2);
        assertThat(week.get("target").asLong()).isEqualTo(3);
        assertThat(week.get("completed").asBoolean()).isFalse();
        assertThat(challenge("WEEK_4_DAYS").get("progress").asLong()).isEqualTo(1);
    }

    @Test
    void reachingTheTargetCompletesTheChallengeAndRecordsIt() throws Exception {
        session(1);
        session(2);
        // Pas de lecture des defis : la reussite est enregistree des l'ajout de la 3e seance.
        session(3);

        Integer rows = jdbc.queryForObject(
                "SELECT count(*) FROM user_challenge_completions WHERE user_id = ?", Integer.class, athlete.id());
        assertThat(rows).isGreaterThanOrEqualTo(1);

        JsonNode week = challenge("WEEK_3_SESSIONS");
        assertThat(week.get("completed").asBoolean()).isTrue();
        assertThat(week.get("completedAt").isNull()).isFalse();
        assertThat(week.get("timesCompleted").asLong()).isEqualTo(1);
        assertThat(challenge("WEEK_5T").get("completed").asBoolean()).isFalse();
    }

    @Test
    void volumeAndSetsAreMeasuredOverThePeriod() throws Exception {
        String sessionId = session(1);
        api.addSet(athlete, sessionId, exerciseId, 50, "100");

        JsonNode volume = challenge("WEEK_5T");
        assertThat(volume.get("progress").asLong()).isEqualTo(5000);
        assertThat(volume.get("completed").asBoolean()).isTrue();
        assertThat(challenge("WEEK_40_SETS").get("progress").asLong()).isEqualTo(1);
        assertThat(challenge("MONTH_25T").get("progress").asLong()).isEqualTo(5000);
    }

    @Test
    void aCompletedChallengeStaysCompletedWhenASessionIsDeleted() throws Exception {
        String first = session(1);
        session(2);
        session(3);
        assertThat(challenge("WEEK_3_SESSIONS").get("completed").asBoolean()).isTrue();

        api.delete(athlete, "/api/training/sessions/" + first).andExpect(status().isNoContent());

        JsonNode week = challenge("WEEK_3_SESSIONS");
        assertThat(week.get("progress").asLong()).isEqualTo(2);
        assertThat(week.get("completed").asBoolean()).isTrue();
    }

    @Test
    void anotherAthletesSessionsDoNotCount() throws Exception {
        Registered other = api.register("ATHLETE");
        api.createSession(other, Instant.now().minus(1, ChronoUnit.MINUTES), 30);

        assertThat(challenge("WEEK_3_SESSIONS").get("progress").asLong()).isZero();
    }

    @Test
    void challengesRequireAnAccount() throws Exception {
        api.get(null, CHALLENGES).andExpect(status().isUnauthorized());
    }

    @Test
    void periodsStartOnMondayAndOnTheFirstOfTheMonth() {
        LocalDate wednesday = LocalDate.of(2026, 11, 25);

        assertThat(ChallengePeriod.WEEK.startOf(wednesday)).isEqualTo(LocalDate.of(2026, 11, 23));
        assertThat(ChallengePeriod.WEEK.endOf(LocalDate.of(2026, 11, 23))).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(ChallengePeriod.WEEK.startOf(LocalDate.of(2026, 11, 23))).isEqualTo(LocalDate.of(2026, 11, 23));
        assertThat(ChallengePeriod.WEEK.startOf(LocalDate.of(2026, 11, 29))).isEqualTo(LocalDate.of(2026, 11, 23));
        assertThat(ChallengePeriod.MONTH.startOf(wednesday)).isEqualTo(LocalDate.of(2026, 11, 1));
        assertThat(ChallengePeriod.MONTH.endOf(LocalDate.of(2026, 12, 1))).isEqualTo(LocalDate.of(2027, 1, 1));
    }
}
