package com.fitcoach.recovery.service;

import java.time.Clock;
import java.time.LocalDate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Bornes communes du module : une donnee saisie ne remonte pas au-dela de la fenetre d'historique, et un
 * recalcul ne la depasse jamais. Sans elles, une nuit datee de 1950 declenchait le recalcul d'environ
 * 27 000 jours pendant la requete HTTP. Un jour recalcule coute de l'ordre de 0,3 s : la fenetre est donc
 * courte (90 jours par defaut, {@code fitcoach.recovery.max-history-days}) pour que la requete la plus
 * lente reste de l'ordre de la demi-minute.
 */
@Component
public class RecoveryLimits {

    private final int maxHistoryDays;
    private final Clock clock;

    public RecoveryLimits(@Value("${fitcoach.recovery.max-history-days:90}") int maxHistoryDays, Clock clock) {
        this.maxHistoryDays = maxHistoryDays;
        this.clock = clock;
    }

    public int maxHistoryDays() {
        return maxHistoryDays;
    }

    /** Plus ancien jour accepte ou recalcule, a la date du jour. */
    public LocalDate earliestDate() {
        return LocalDate.now(clock).minusDays(maxHistoryDays);
    }
}
