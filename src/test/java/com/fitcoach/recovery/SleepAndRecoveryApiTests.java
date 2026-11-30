package com.fitcoach.recovery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Sommeil, reglages, questionnaire et seances annotees : donnees de sante, privees a chaque compte (meme un coach
 * n'y accede pas) et validees a l'entree.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SleepAndRecoveryApiTests {

    private static final String SLEEP = "/api/recovery/sleep";
    private static final String SETTINGS = "/api/recovery/settings";
    private static final String CHECKINS = "/api/recovery/checkins";

    @Autowired
    private MockMvc mockMvc;

    private ApiClient api;
    private Registered alice;
    private Registered bob;
    private Registered coach;

    @BeforeEach
    void setUp() throws Exception {
        api = new ApiClient(mockMvc);
        alice = api.register("ATHLETE");
        bob = api.register("ATHLETE");
        coach = api.register("COACH");
    }

    private Map<String, Object> night(int daysAgo, int quality) {
        Instant wake = Instant.now().minus(daysAgo, ChronoUnit.DAYS).minus(1, ChronoUnit.HOURS);
        Map<String, Object> body = new HashMap<>();
        body.put("bedtime", wake.minus(450, ChronoUnit.MINUTES).toString());
        body.put("wakeTime", wake.toString());
        body.put("awakeMinutes", 20);
        body.put("sleepQuality", quality);
        body.put("nightAwakenings", 1);
        body.put("notes", "Nuit de test");
        return body;
    }

    private String record(Registered owner, int daysAgo) throws Exception {
        return api.json(api.post(owner, SLEEP, night(daysAgo, 8)).andExpect(status().isCreated())).get("id").asText();
    }

    private String period() {
        return "?from=" + LocalDate.now().minusDays(9) + "&to=" + LocalDate.now().plusDays(1);
    }

    // ----------------------------------------------------------------- sommeil

    @Test
    void aNightCanBeRecordedReadChangedAndDeleted() throws Exception {
        String id = record(alice, 1);

        JsonNode read = api.json(api.get(alice, SLEEP + "/" + id).andExpect(status().isOk()));
        assertThat(read.get("sleepQuality").asInt()).isEqualTo(8);
        assertThat(api.json(api.get(alice, SLEEP + period())).toString()).contains(id);

        api.put(alice, SLEEP + "/" + id, night(1, 4)).andExpect(status().isOk());
        assertThat(api.json(api.get(alice, SLEEP + "/" + id)).get("sleepQuality").asInt()).isEqualTo(4);

        api.delete(alice, SLEEP + "/" + id).andExpect(status().is2xxSuccessful());
        api.get(alice, SLEEP + "/" + id).andExpect(status().isNotFound());
    }

    @Test
    void oneNightPerDay() throws Exception {
        record(alice, 2);

        api.post(alice, SLEEP, night(2, 6)).andExpect(status().isConflict());
        // Un autre jour, ou un autre compte, reste possible.
        api.post(alice, SLEEP, night(3, 6)).andExpect(status().isCreated());
        api.post(bob, SLEEP, night(2, 6)).andExpect(status().isCreated());
    }

    @Test
    void nightsAreInvisibleAndUntouchableForEveryoneElse_includingACoach() throws Exception {
        String id = record(alice, 1);

        for (Registered other : new Registered[] {bob, coach}) {
            api.get(other, SLEEP + "/" + id).andExpect(status().isNotFound());
            api.put(other, SLEEP + "/" + id, night(1, 1)).andExpect(status().isNotFound());
            api.delete(other, SLEEP + "/" + id).andExpect(status().isNotFound());
            assertThat(api.json(api.get(other, SLEEP + period())).toString()).doesNotContain(id);
        }
        // Intacte apres les tentatives.
        assertThat(api.json(api.get(alice, SLEEP + "/" + id)).get("sleepQuality").asInt()).isEqualTo(8);
    }

    @Test
    void invalidNightsAreRefused() throws Exception {
        Map<String, Object> body = night(1, 8);

        body.put("sleepQuality", 11);
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());
        body.put("sleepQuality", 0);
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        body = night(1, 8);
        body.put("notes", "x".repeat(2001));
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        body = night(1, 8);
        body.put("wakeTime", Instant.now().plus(2, ChronoUnit.DAYS).toString());
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        body = night(1, 8);
        body.put("bedtime", Instant.now().minus(10, ChronoUnit.MINUTES).toString());
        body.put("wakeTime", Instant.now().minus(8, ChronoUnit.HOURS).toString());
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        // Plus de 24 h de sommeil.
        body = night(1, 8);
        body.put("bedtime", Instant.now().minus(60, ChronoUnit.HOURS).toString());
        body.put("wakeTime", Instant.now().minus(1, ChronoUnit.HOURS).toString());
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        // Eveil nocturne superieur a la duree du sommeil.
        body = night(1, 8);
        body.put("awakeMinutes", 1400);
        api.post(alice, SLEEP, body).andExpect(status().isBadRequest());

        assertThat(api.json(api.get(alice, SLEEP + period()))).isEmpty();
    }

    @Test
    void everyEndpointRequiresAnAccount() throws Exception {
        api.get(null, SLEEP + period()).andExpect(status().isUnauthorized());
        api.post(null, SLEEP, night(1, 5)).andExpect(status().isUnauthorized());
        api.get(null, SETTINGS).andExpect(status().isUnauthorized());
        api.get(null, "/api/recovery/overview").andExpect(status().isUnauthorized());
        api.get(null, "/api/recovery/assessments/today").andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------------------ reglages

    @Test
    void theSleepTargetHasADefaultIsBoundedAndPrivate() throws Exception {
        assertThat(api.json(api.get(alice, SETTINGS).andExpect(status().isOk())).get("sleepTargetMinutes").asInt())
                .isEqualTo(480);

        api.put(alice, SETTINGS, Map.of("sleepTargetMinutes", 450)).andExpect(status().isOk());
        api.put(alice, SETTINGS, Map.of("sleepTargetMinutes", 100)).andExpect(status().isBadRequest());
        api.put(alice, SETTINGS, Map.of("sleepTargetMinutes", 900)).andExpect(status().isBadRequest());

        assertThat(api.json(api.get(alice, SETTINGS)).get("sleepTargetMinutes").asInt()).isEqualTo(450);
        assertThat(api.json(api.get(bob, SETTINGS)).get("sleepTargetMinutes").asInt()).isEqualTo(480);
    }

    // ------------------------------------------------------------- questionnaire

    @Test
    void theDailyCheckinIsSavedBoundedAndPrivate() throws Exception {
        Map<String, Object> checkin = new HashMap<>(Map.of(
                "checkinDate", LocalDate.now().toString(),
                "energyLevel", 7,
                "fatigueLevel", 3,
                "stressLevel", 2,
                "muscleSoreness", 4));
        api.put(alice, CHECKINS, checkin).andExpect(status().isOk());
        api.get(alice, CHECKINS + "/" + LocalDate.now()).andExpect(status().isOk());
        api.get(bob, CHECKINS + "/" + LocalDate.now()).andExpect(status().isNotFound());
        api.get(coach, CHECKINS + "/" + LocalDate.now()).andExpect(status().isNotFound());

        checkin.put("energyLevel", 11);
        api.put(alice, CHECKINS, checkin).andExpect(status().isBadRequest());
        checkin.put("energyLevel", 5);
        checkin.put("checkinDate", LocalDate.now().plusDays(1).toString());
        api.put(alice, CHECKINS, checkin).andExpect(status().isBadRequest());
    }

    // --------------------------------------------------------- seances et scores

    @Test
    void aWorkoutCanOnlyBeAnnotatedByItsOwner() throws Exception {
        String session = api.createSession(alice, Instant.now().minus(10, ChronoUnit.MINUTES), 40);
        String details = "/api/recovery/training/workouts/" + session + "/details";

        api.put(bob, details, Map.of("sessionRpe", 7.5)).andExpect(status().isNotFound());
        api.get(bob, "/api/recovery/training/workouts/" + session).andExpect(status().isNotFound());
        api.put(coach, details, Map.of("sessionRpe", 7.5)).andExpect(status().isNotFound());

        api.put(alice, details, Map.of("sessionRpe", 7.5)).andExpect(status().isOk());
        api.put(alice, details, Map.of("sessionRpe", 11)).andExpect(status().isBadRequest());
        api.put(alice, details, Map.of("sessionRpe", 0.5)).andExpect(status().isBadRequest());
    }

    @Test
    void scoresAreComputedFromTheNightAndAreEmptyWithoutData() throws Exception {
        // Sans donnee : la vue d'ensemble repond (vide) ; « aujourd'hui » n'existe pas encore (404, jamais 500).
        api.get(bob, "/api/recovery/overview").andExpect(status().isOk());
        api.get(bob, "/api/recovery/assessments/today").andExpect(status().isNotFound());

        api.post(alice, SLEEP, night(0, 9)).andExpect(status().isCreated());
        JsonNode today = api.json(api.get(alice, "/api/recovery/assessments/today").andExpect(status().isOk()));

        double score = today.get("sleepScore").asDouble();
        assertThat(score).isBetween(1.0, 100.0);
        // Une nuit mediocre donne un score plus bas que la bonne nuit, toutes choses egales par ailleurs.
        Registered poor = api.register("ATHLETE");
        api.post(poor, SLEEP, night(0, 2)).andExpect(status().isCreated());
        double poorScore = api.json(api.get(poor, "/api/recovery/assessments/today")).get("sleepScore").asDouble();
        assertThat(poorScore).isLessThan(score);
    }

    @Test
    void theRecalculationPeriodIsBounded() throws Exception {
        api.post(alice, "/api/recovery/assessments/recalculate?from=" + LocalDate.now().minusDays(2) + "&to=" + LocalDate.now(), Map.of())
                .andExpect(status().isOk());
        api.post(alice, "/api/recovery/assessments/recalculate?from=" + LocalDate.now().minusDays(1000) + "&to=" + LocalDate.now(), Map.of())
                .andExpect(status().isBadRequest());
        api.post(alice, "/api/recovery/assessments/recalculate?from=" + LocalDate.now() + "&to=" + LocalDate.now().plusDays(1), Map.of())
                .andExpect(status().isBadRequest());
    }
}
