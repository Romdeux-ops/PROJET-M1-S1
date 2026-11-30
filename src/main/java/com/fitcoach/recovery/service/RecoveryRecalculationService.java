package com.fitcoach.recovery.service;

import com.fitcoach.recovery.domain.RecoveryAssessment;
import com.fitcoach.recovery.domain.SleepLog;
import com.fitcoach.recovery.event.RecoveryDataChangedEvent;
import com.fitcoach.recovery.repository.RecoveryAssessmentRepository;
import com.fitcoach.recovery.repository.SleepLogRepository;

import jakarta.annotation.PreDestroy;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Recalcule les evaluations de recuperation apres
 * validation des modifications des donnees sources.
 */
@Service
public class RecoveryRecalculationService {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(
                    RecoveryRecalculationService.class
            );

    /** Jours par transaction : une transaction longue ralentit a chaque jour et bloque les autres calculs. */
    private static final int MAX_BATCH_DAYS = 7;

    /** Au-dela de cette anciennete, le recalcul est trop long pour se faire pendant la requete. */
    private static final int MAX_IMMEDIATE_DAYS = 7;

    private final RecoveryAssessmentService assessmentService;

    private final RecoveryAssessmentRepository assessmentRepository;

    private final SleepLogRepository sleepLogRepository;

    private final Clock clock;
    private final RecoveryLimits limits;

    /**
     * Recalculs declenches par d'autres modules (seance, poids) : ils ne bloquent pas la requete qui les
     * provoque. Un recalcul coute ~0,3 s par jour, et ajouter dix series d'affilee en declencherait dix : les
     * demandes d'un meme utilisateur sont regroupees (on garde la date la plus ancienne) et jouees une seule
     * fois, apres un court delai, par un seul fil.
     */
    private final Map<UUID, LocalDate> pendingFrom = new ConcurrentHashMap<>();

    private final Set<UUID> scheduledUsers = ConcurrentHashMap.newKeySet();

    private final ScheduledExecutorService background =
            Executors.newSingleThreadScheduledExecutor(task -> {
                Thread thread = new Thread(task, "recovery-recalculation");
                thread.setDaemon(true);
                return thread;
            });

    private final long delayMillis;

    public RecoveryRecalculationService(
            RecoveryAssessmentService assessmentService,
            RecoveryAssessmentRepository assessmentRepository,
            SleepLogRepository sleepLogRepository,
            Clock clock,
            RecoveryLimits limits,
            @Value("${fitcoach.recovery.recalculation-delay-ms:1500}") long delayMillis
    ) {

        this.assessmentService = assessmentService;
        this.assessmentRepository = assessmentRepository;
        this.sleepLogRepository = sleepLogRepository;
        this.clock = clock;
        this.limits = limits;
        this.delayMillis = delayMillis;
    }

    // ==========================================
    // Reception des evenements
    // ==========================================

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    // Hors transaction : chaque lot de recalculateRange valide la sienne.
    @Transactional(
            propagation = Propagation.NOT_SUPPORTED
    )
    public void handleDataChanged(
            RecoveryDataChangedEvent event
    ) {

        LocalDate today = LocalDate.now(clock);

        // Fenetre plafonnee : une donnee tres ancienne ne doit pas declencher des milliers de calculs.
        LocalDate from = max(
                resolveStartDate(
                        event,
                        today
                ),
                limits.earliestDate()
        );

        if (from.isAfter(today)) {
            return;
        }

        LOGGER.debug(
                "Recovery recalculation: user={}, from={}, to={}, reason={}",
                event.userId(),
                from,
                today,
                event.changeType()
        );

        if (from.isBefore(today.minusDays(MAX_IMMEDIATE_DAYS))) {
            scheduleRecalculation(event.userId(), from);
            return;
        }

        try {
            recalculateInBatches(
                    event.userId(),
                    from,
                    today
            );
        } catch (RuntimeException e) {
            // La donnee est deja enregistree : un echec (calcul concurrent) ne doit pas faire echouer la requete.
            LOGGER.warn("Recovery recalculation failed, retrying in background: user={}, from={}", event.userId(), from, e);
            scheduleRecalculation(event.userId(), from);
        }
    }

    /**
     * Programme le recalcul des indicateurs de {@code userId} a partir de {@code from} (plafonne a la fenetre
     * d'historique). Plusieurs demandes rapprochees ne donnent qu'un recalcul, sur la plus large periode.
     */
    public void scheduleRecalculation(UUID userId, LocalDate from) {

        LocalDate start = max(from, limits.earliestDate());

        if (start.isAfter(LocalDate.now(clock))) {
            return;
        }

        pendingFrom.merge(userId, start, (a, b) -> a.isBefore(b) ? a : b);

        if (scheduledUsers.add(userId)) {
            background.schedule(
                    () -> runScheduled(userId),
                    delayMillis,
                    TimeUnit.MILLISECONDS
            );
        }
    }

    private void runScheduled(UUID userId) {

        // Libere avant de lire : une demande arrivee pendant le calcul reprogramme un nouveau passage.
        scheduledUsers.remove(userId);

        LocalDate from = pendingFrom.remove(userId);

        if (from == null) {
            return;
        }

        try {
            recalculateInBatches(userId, from, LocalDate.now(clock));
        } catch (RuntimeException e) {
            // Un echec ne doit jamais tuer le fil : le bouton « Actualiser » reste disponible.
            LOGGER.warn("Recovery background recalculation failed: user={}, from={}", userId, from, e);
        }
    }

    @PreDestroy
    void stopBackgroundRecalculation() {
        background.shutdownNow();
    }

    private static LocalDate max(LocalDate a, LocalDate b) {
        return a.isAfter(b) ? a : b;
    }

    // ==========================================
    // Determination de la date de depart
    // ==========================================

    private LocalDate resolveStartDate(
            RecoveryDataChangedEvent event,
            LocalDate today
    ) {

        if (event.changeType() ==
                RecoveryDataChangedEvent.ChangeType.SETTINGS_CHANGED) {

            return findFirstRelevantDate(
                    event.userId(),
                    today
            );
        }

        return event.affectedFrom();
    }

    private LocalDate findFirstRelevantDate(
            UUID userId,
            LocalDate today
    ) {

        LocalDate earliest = today;

        List<RecoveryAssessment> assessments =
                assessmentRepository
                        .findByUserIdAndAssessmentDateBetweenOrderByAssessmentDateAsc(
                                userId,
                                LocalDate.of(1, 1, 1),
                                today
                        );

        if (!assessments.isEmpty()) {

            LocalDate firstAssessmentDate =
                    assessments.getFirst()
                            .getAssessmentDate();

            if (firstAssessmentDate.isBefore(earliest)) {
                earliest = firstAssessmentDate;
            }
        }

        List<SleepLog> sleepLogs =
                sleepLogRepository
                        .findByUserIdAndSleepDateBetweenOrderBySleepDateAsc(
                                userId,
                                LocalDate.of(1, 1, 1),
                                today
                        );

        if (!sleepLogs.isEmpty()) {

            LocalDate firstSleepDate =
                    sleepLogs.getFirst()
                            .getSleepDate();

            if (firstSleepDate.isBefore(earliest)) {
                earliest = firstSleepDate;
            }
        }

        return earliest;
    }

    // ==========================================
    // Recalcul par lots chronologiques
    // ==========================================

    private void recalculateInBatches(
            UUID userId,
            LocalDate from,
            LocalDate to
    ) {

        LocalDate batchStart = from;

        while (!batchStart.isAfter(to)) {

            LocalDate batchEnd =
                    batchStart.plusDays(MAX_BATCH_DAYS - 1);

            if (batchEnd.isAfter(to)) {
                batchEnd = to;
            }

            assessmentService.recalculateRange(
                    userId,
                    batchStart,
                    batchEnd
            );

            batchStart = batchEnd.plusDays(1);
        }
    }
}