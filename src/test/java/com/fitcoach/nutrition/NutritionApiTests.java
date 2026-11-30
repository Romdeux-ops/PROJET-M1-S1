package com.fitcoach.nutrition;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Nutrition : catalogue, journal des repas, objectifs et recettes. Les donnees sont privees a chaque compte. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NutritionApiTests {

    private static final String FOODS = "/api/nutrition/foods";
    private static final String MEALS = "/api/nutrition/meals";
    private static final String PLANS = "/api/nutrition/plans";
    private static final String RECIPES = "/api/nutrition/recipes";

    @Autowired
    private MockMvc mockMvc;

    private ApiClient api;
    private Registered alice;
    private Registered bob;
    private String foodId;

    @BeforeEach
    void setUp() throws Exception {
        api = new ApiClient(mockMvc);
        alice = api.register("ATHLETE");
        bob = api.register("ATHLETE");
        foodId = api.json(api.get(alice, FOODS).andExpect(status().isOk())).get(0).get("id").asText();
    }

    private String meal(Registered owner) throws Exception {
        return api.json(api.post(
                                owner,
                                MEALS,
                                Map.of("mealType", "BREAKFAST", "consumedAt", Instant.now().minus(5, ChronoUnit.MINUTES).toString()))
                        .andExpect(status().isCreated()))
                .get("id")
                .asText();
    }

    private JsonNode addItem(Registered owner, String mealId, double grams) throws Exception {
        return api.json(api.post(owner, MEALS + "/" + mealId + "/items", Map.of("foodId", foodId, "quantityG", grams))
                .andExpect(status().is2xxSuccessful()));
    }

    private static double calories(JsonNode meal) {
        double total = 0;
        for (JsonNode item : meal.get("items")) {
            total += item.get("caloriesKcal").asDouble();
        }
        return total;
    }

    private Map<String, Object> recipe(String name, int servings) {
        return Map.of(
                "name", name,
                "servings", servings,
                "items", List.of(Map.of("foodId", foodId, "quantityG", 200)));
    }

    // ------------------------------------------------------------- catalogue

    @Test
    void theFoodCatalogIsSeededSearchableAndRequiresAnAccount() throws Exception {
        JsonNode all = api.json(api.get(alice, FOODS).andExpect(status().isOk()));
        assertThat(all.size()).isGreaterThan(10);
        String name = all.get(0).get("name").asText();

        JsonNode found = api.json(api.get(alice, FOODS + "/search?name=" + name.substring(0, 3)).andExpect(status().isOk()));
        assertThat(found.size()).isPositive();
        api.get(alice, FOODS + "/" + foodId).andExpect(status().isOk());
        api.get(alice, FOODS + "/" + java.util.UUID.randomUUID()).andExpect(status().isNotFound());
        api.get(null, FOODS).andExpect(status().isUnauthorized());
    }

    // ----------------------------------------------------------------- repas

    @Test
    void nutrientsScaleWithTheQuantityEaten() throws Exception {
        String small = meal(alice);
        String large = meal(alice);

        double hundred = calories(addItem(alice, small, 100));
        double twoHundred = calories(addItem(alice, large, 200));

        assertThat(hundred).isPositive();
        assertThat(twoHundred).isCloseTo(hundred * 2, org.assertj.core.data.Offset.offset(0.5));
    }

    @Test
    void anItemQuantityCanBeChangedAndRemoved() throws Exception {
        String meal = meal(alice);
        JsonNode created = addItem(alice, meal, 100);
        String itemId = created.get("items").get(0).get("id").asText();
        double before = calories(created);

        JsonNode updated = api.json(api.put(alice, MEALS + "/" + meal + "/items/" + itemId, Map.of("quantityG", 300))
                .andExpect(status().isOk()));
        assertThat(calories(updated)).isGreaterThan(before * 2.5);

        api.delete(alice, MEALS + "/" + meal + "/items/" + itemId).andExpect(status().is2xxSuccessful());
        assertThat(api.json(api.get(alice, MEALS + "/" + meal)).get("items")).isEmpty();
        api.delete(alice, MEALS + "/" + meal).andExpect(status().is2xxSuccessful());
        api.get(alice, MEALS + "/" + meal).andExpect(status().isNotFound());
    }

    @Test
    void mealsAreListedByPeriodAndStayPrivate() throws Exception {
        String mine = meal(alice);
        Instant start = Instant.now().minus(1, ChronoUnit.HOURS);
        Instant end = Instant.now().plus(1, ChronoUnit.HOURS);

        JsonNode aliceMeals = api.json(api.get(alice, MEALS + "?start=" + start + "&end=" + end).andExpect(status().isOk()));
        JsonNode bobMeals = api.json(api.get(bob, MEALS + "?start=" + start + "&end=" + end).andExpect(status().isOk()));

        assertThat(aliceMeals.toString()).contains(mine);
        assertThat(bobMeals.toString()).doesNotContain(mine);
    }

    @Test
    void anotherAccountCannotReadChangeOrDeleteSomeoneElsesMeal() throws Exception {
        String mine = meal(alice);
        JsonNode withItem = addItem(alice, mine, 100);
        String itemId = withItem.get("items").get(0).get("id").asText();

        api.get(bob, MEALS + "/" + mine).andExpect(status().isNotFound());
        api.post(bob, MEALS + "/" + mine + "/items", Map.of("foodId", foodId, "quantityG", 50)).andExpect(status().isNotFound());
        api.put(bob, MEALS + "/" + mine + "/items/" + itemId, Map.of("quantityG", 999)).andExpect(status().isNotFound());
        api.delete(bob, MEALS + "/" + mine + "/items/" + itemId).andExpect(status().isNotFound());
        api.delete(bob, MEALS + "/" + mine).andExpect(status().isNotFound());

        // Rien n'a bouge chez le proprietaire.
        JsonNode intact = api.json(api.get(alice, MEALS + "/" + mine).andExpect(status().isOk()));
        assertThat(intact.get("items")).hasSize(1);
        assertThat(intact.get("items").get(0).get("quantityG").asDouble()).isEqualTo(100.0);
    }

    @Test
    void invalidMealsAndQuantitiesAreRefused() throws Exception {
        String meal = meal(alice);

        api.post(alice, MEALS, Map.of("mealType", "BRUNCH")).andExpect(status().isBadRequest());
        api.post(alice, MEALS, Map.of("mealType", "LUNCH", "notes", "x".repeat(2001))).andExpect(status().isBadRequest());
        api.post(alice, MEALS + "/" + meal + "/items", Map.of("foodId", foodId, "quantityG", 0)).andExpect(status().isBadRequest());
        api.post(alice, MEALS + "/" + meal + "/items", Map.of("foodId", foodId, "quantityG", -50)).andExpect(status().isBadRequest());
        api.post(alice, MEALS + "/" + meal + "/items", Map.of("foodId", java.util.UUID.randomUUID().toString(), "quantityG", 50))
                .andExpect(status().is4xxClientError());
        api.get(null, MEALS + "?start=" + Instant.now() + "&end=" + Instant.now()).andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------------- objectifs

    @Test
    void aNutritionPlanIsSavedAndIsPrivate() throws Exception {
        Map<String, Object> plan = Map.of(
                "caloriesGoal", 2400, "proteinGoalG", 150, "carbohydratesGoalG", 280, "fatGoalG", 70);
        api.post(alice, PLANS, plan).andExpect(status().isCreated());

        JsonNode current = api.json(api.get(alice, PLANS + "/current").andExpect(status().isOk()));
        assertThat(current.get("caloriesGoal").asDouble()).isEqualTo(2400.0);
        api.get(alice, PLANS + "/by-date?date=" + LocalDate.now()).andExpect(status().isOk());
        api.get(bob, PLANS + "/current").andExpect(status().isNotFound());
        api.get(bob, PLANS + "/by-date?date=" + LocalDate.now()).andExpect(status().isNotFound());
    }

    @Test
    void invalidPlansAreRefused() throws Exception {
        api.post(alice, PLANS, Map.of("caloriesGoal", 0, "proteinGoalG", 100, "carbohydratesGoalG", 200, "fatGoalG", 60))
                .andExpect(status().isBadRequest());
        api.post(alice, PLANS, Map.of("caloriesGoal", -500, "proteinGoalG", 100, "carbohydratesGoalG", 200, "fatGoalG", 60))
                .andExpect(status().isBadRequest());
        api.post(alice, PLANS, Map.of("caloriesGoal", 2000, "proteinGoalG", -1, "carbohydratesGoalG", 200, "fatGoalG", 60))
                .andExpect(status().isBadRequest());
        api.post(alice, PLANS, Map.of(
                        "caloriesGoal", 2000, "proteinGoalG", 100, "carbohydratesGoalG", 200, "fatGoalG", 60,
                        "validFrom", LocalDate.now().toString(), "validTo", LocalDate.now().minusDays(3).toString()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void twoPlansCannotOverlapForTheSameAccount() throws Exception {
        Map<String, Object> plan = Map.of(
                "caloriesGoal", 2000, "proteinGoalG", 100, "carbohydratesGoalG", 200, "fatGoalG", 60,
                "validFrom", LocalDate.now().toString());
        api.post(alice, PLANS, plan).andExpect(status().isCreated());

        // Refus metier (400, comme les autres regles de dates), avec une explication claire.
        api.post(alice, PLANS, plan)
                .andExpect(status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.detail")
                        .value(org.hamcrest.Matchers.containsString("existe")));
        // L'autre compte n'est pas concerne.
        api.post(bob, PLANS, plan).andExpect(status().isCreated());
    }

    // --------------------------------------------------------------- recettes

    @Test
    void aRecipeComputesItsNutritionPerServing() throws Exception {
        JsonNode one = api.json(api.post(alice, RECIPES, recipe("Bol 1", 1)).andExpect(status().isCreated()));
        JsonNode two = api.json(api.post(alice, RECIPES, recipe("Bol 2", 2)).andExpect(status().isCreated()));

        BigDecimal perOne = one.get("caloriesPerServing").decimalValue();
        BigDecimal perTwo = two.get("caloriesPerServing").decimalValue();
        assertThat(perOne).isPositive();
        assertThat(perOne.doubleValue()).isCloseTo(perTwo.doubleValue() * 2, org.assertj.core.data.Offset.offset(0.5));
    }

    @Test
    void updatingARecipeReplacesItsIngredientsWithoutAConstraintError() throws Exception {
        String id = api.json(api.post(alice, RECIPES, recipe("Modifiable", 2)).andExpect(status().isCreated())).get("id").asText();
        String other = api.json(api.get(alice, FOODS)).get(1).get("id").asText();

        // Memes positions (0, 1) que les anciens ingredients : provoquait un 409 (insertions avant suppressions).
        JsonNode updated = api.json(api.put(
                        alice,
                        RECIPES + "/" + id,
                        Map.of(
                                "name", "Modifiable",
                                "servings", 2,
                                "items", List.of(Map.of("foodId", foodId, "quantityG", 50), Map.of("foodId", other, "quantityG", 80))))
                .andExpect(status().isOk()));

        assertThat(updated.get("items")).hasSize(2);
        assertThat(api.json(api.get(alice, RECIPES + "/" + id)).get("items")).hasSize(2);
    }

    @Test
    void aRecipeCanBeChangedAndDeletedByItsOwnerOnly() throws Exception {
        String id = api.json(api.post(alice, RECIPES, recipe("Secrete", 2)).andExpect(status().isCreated())).get("id").asText();

        api.get(bob, RECIPES + "/" + id).andExpect(status().isNotFound());
        api.put(bob, RECIPES + "/" + id, recipe("Volee", 2)).andExpect(status().isNotFound());
        api.delete(bob, RECIPES + "/" + id).andExpect(status().isNotFound());
        assertThat(api.json(api.get(bob, RECIPES).andExpect(status().isOk())).toString()).doesNotContain(id);

        api.put(alice, RECIPES + "/" + id, recipe("Renommee", 4)).andExpect(status().isOk());
        assertThat(api.json(api.get(alice, RECIPES + "/" + id)).get("name").asText()).isEqualTo("Renommee");
        api.delete(alice, RECIPES + "/" + id).andExpect(status().is2xxSuccessful());
        api.get(alice, RECIPES + "/" + id).andExpect(status().isNotFound());
    }

    @Test
    void invalidRecipesAreRefused() throws Exception {
        api.post(alice, RECIPES, Map.of("name", "", "servings", 2, "items", List.of(Map.of("foodId", foodId, "quantityG", 100))))
                .andExpect(status().isBadRequest());
        api.post(alice, RECIPES, Map.of("name", "Sans ingredient", "servings", 2, "items", List.of()))
                .andExpect(status().isBadRequest());
        api.post(alice, RECIPES, Map.of("name", "Zero portion", "servings", 0, "items", List.of(Map.of("foodId", foodId, "quantityG", 100))))
                .andExpect(status().isBadRequest());
        api.post(alice, RECIPES, Map.of("name", "Quantite nulle", "servings", 2, "items", List.of(Map.of("foodId", foodId, "quantityG", 0))))
                .andExpect(status().isBadRequest());
        api.post(alice, RECIPES, Map.of("name", "Inconnu", "servings", 2, "items", List.of(Map.of("foodId", java.util.UUID.randomUUID().toString(), "quantityG", 100))))
                .andExpect(status().is4xxClientError());
        api.post(null, RECIPES, recipe("Anonyme", 1)).andExpect(status().isUnauthorized());
    }
}
