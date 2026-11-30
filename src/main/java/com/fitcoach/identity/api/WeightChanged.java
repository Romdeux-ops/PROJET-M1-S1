package com.fitcoach.identity.api;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Evenement publie quand une mesure de poids est enregistree ou supprimee, pour que les modules qui s'en
 * servent (recuperation : calories actives) recalculent leurs resultats.
 */
public record WeightChanged(UUID userId, LocalDate measuredOn) {}
