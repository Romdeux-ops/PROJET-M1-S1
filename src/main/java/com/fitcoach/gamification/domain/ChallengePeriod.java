package com.fitcoach.gamification.domain;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/** Periode d'un defi : semaine (du lundi) ou mois civil. */
public enum ChallengePeriod {
    WEEK,
    MONTH;

    /** Premier jour de la periode qui contient {@code day}. */
    public LocalDate startOf(LocalDate day) {
        return this == WEEK
                ? day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                : day.withDayOfMonth(1);
    }

    /** Premier jour de la periode suivante (borne exclusive). */
    public LocalDate endOf(LocalDate periodStart) {
        return this == WEEK ? periodStart.plusWeeks(1) : periodStart.plusMonths(1);
    }
}
