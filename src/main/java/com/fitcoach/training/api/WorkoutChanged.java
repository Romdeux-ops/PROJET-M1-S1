package com.fitcoach.training.api;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Evenement publie quand le carnet d'un athlete change (seance creee, modifiee, supprimee, serie ajoutee ou
 * retiree). D'autres modules (recuperation) s'y abonnent pour recalculer ce qui en depend.
 *
 * @param affectedFrom premier jour concerne : la date de la seance, ou la plus ancienne de l'ancienne et de la
 *     nouvelle date quand une seance est deplacee
 */
public record WorkoutChanged(UUID athleteId, LocalDate affectedFrom) {}
