package com.fitcoach.coaching;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Comparaison de la progression des athletes d'un meme coach : reservee au coach, limitee a ses athletes actifs. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AthleteComparisonTests {

    private static final String COMPARISON = "/api/coaching/comparison";

    @Autowired
    private MockMvc mockMvc;

    private ApiClient api;
    private Registered coach;
    private String exerciseId;

    @BeforeEach
    void setUp() throws Exception {
        api = new ApiClient(mockMvc);
        coach = api.register("COACH");
        exerciseId = api.createExercise(coach);
    }

    private Registered follower() throws Exception {
        Registered athlete = api.register("ATHLETE");
        api.attachCoach(coach, athlete);
        return athlete;
    }

    private void train(Registered athlete, int daysAgo, String weightKg, int reps) throws Exception {
        String session = api.createSession(athlete, Instant.now().minus(daysAgo, ChronoUnit.DAYS).minus(1, ChronoUnit.MINUTES), 45);
        api.addSet(athlete, session, exerciseId, reps, weightKg);
    }

    private JsonNode compare(String query) throws Exception {
        return api.json(api.get(coach, COMPARISON + query).andExpect(status().isOk()));
    }

    private JsonNode rowOf(JsonNode comparison, Registered athlete) {
        for (JsonNode row : comparison.get("athletes")) {
            if (athlete.id().toString().equals(row.get("athlete").get("id").asText())) {
                return row;
            }
        }
        throw new AssertionError("athlete absent de la comparaison");
    }

    @Test
    void aCoachWithoutAthletesGetsAnEmptyComparison() throws Exception {
        JsonNode result = compare("");

        assertThat(result.get("athletes")).isEmpty();
        assertThat(result.get("weeks").asInt()).isEqualTo(4);
    }

    @Test
    void itComparesTheActiveAthletesAndRanksThemByVolume() throws Exception {
        Registered strong = follower();
        Registered light = follower();
        Registered idle = follower();
        train(strong, 1, "100", 10);
        train(strong, 3, "100", 10);
        train(light, 2, "20", 10);

        JsonNode result = compare("?weeks=2");

        assertThat(result.get("athletes")).hasSize(3);
        assertThat(result.get("athletes").get(0).get("athlete").get("id").asText()).isEqualTo(strong.id().toString());
        JsonNode strongRow = rowOf(result, strong);
        assertThat(strongRow.get("sessions").asInt()).isEqualTo(2);
        assertThat(strongRow.get("trainingDays").asInt()).isEqualTo(2);
        assertThat(strongRow.get("volumeKg").asDouble()).isEqualTo(2000.0);
        assertThat(rowOf(result, light).get("volumeKg").asDouble()).isEqualTo(200.0);
        JsonNode idleRow = rowOf(result, idle);
        assertThat(idleRow.get("sessions").asInt()).isZero();
        assertThat(idleRow.get("volumeKg").asDouble()).isZero();
        assertThat(idleRow.get("adherencePercent").isNull()).isTrue();
    }

    @Test
    void thePreviousPeriodGivesTheTrend() throws Exception {
        Registered athlete = follower();
        train(athlete, 2, "100", 10);
        // Hors de la periode d'une semaine, dans la semaine precedente.
        train(athlete, 10, "50", 10);

        JsonNode row = rowOf(compare("?weeks=1"), athlete);

        assertThat(row.get("volumeKg").asDouble()).isEqualTo(1000.0);
        assertThat(row.get("previousVolumeKg").asDouble()).isEqualTo(500.0);
        assertThat(row.get("sessions").asInt()).isEqualTo(1);
    }

    @Test
    void anAthleteOutsideThePeriodIsNotCounted() throws Exception {
        Registered athlete = follower();
        train(athlete, 20, "100", 10);

        JsonNode row = rowOf(compare("?weeks=1"), athlete);

        assertThat(row.get("sessions").asInt()).isZero();
        assertThat(row.get("volumeKg").asDouble()).isZero();
    }

    @Test
    void onlyTheCoachsOwnActiveAthletesAreCompared() throws Exception {
        Registered mine = follower();
        Registered otherCoach = api.register("COACH");
        Registered theirs = api.register("ATHLETE");
        api.attachCoach(otherCoach, theirs);
        Registered invited = api.register("ATHLETE");
        api.invite(coach, invited).andExpect(status().isCreated());
        train(theirs, 1, "100", 10);

        JsonNode result = compare("");

        assertThat(result.get("athletes")).hasSize(1);
        assertThat(result.get("athletes").get(0).get("athlete").get("id").asText()).isEqualTo(mine.id().toString());
    }

    @Test
    void theComparisonNeverExposesEmailsAndTheWindowIsBounded() throws Exception {
        Registered athlete = follower();

        JsonNode wide = compare("?weeks=500");
        JsonNode tiny = compare("?weeks=0");

        assertThat(wide.get("weeks").asInt()).isEqualTo(12);
        assertThat(tiny.get("weeks").asInt()).isEqualTo(1);
        assertThat(wide.toString()).doesNotContain(athlete.email());
    }

    @Test
    void onlyACoachCanCompare() throws Exception {
        Registered athlete = follower();

        api.get(athlete, COMPARISON).andExpect(status().isForbidden());
        api.get(null, COMPARISON).andExpect(status().isUnauthorized());
    }
}
