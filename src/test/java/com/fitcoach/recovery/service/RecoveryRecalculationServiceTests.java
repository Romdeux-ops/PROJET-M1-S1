package com.fitcoach.recovery.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fitcoach.recovery.event.RecoveryDataChangedEvent;
import com.fitcoach.recovery.event.RecoveryDataChangedEvent.ChangeType;
import com.fitcoach.recovery.repository.RecoveryAssessmentRepository;
import com.fitcoach.recovery.repository.SleepLogRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/** Une saisie recente est recalculee tout de suite ; une saisie ancienne ne bloque jamais la requete. */
class RecoveryRecalculationServiceTests {

    private static final long NEVER_DURING_THE_TEST = 3_600_000;

    private final Clock clock = Clock.fixed(Instant.parse("2026-11-30T12:00:00Z"), ZoneOffset.UTC);
    private final LocalDate today = LocalDate.now(clock);
    private final UUID userId = UUID.randomUUID();
    private final RecoveryAssessmentService assessments = mock(RecoveryAssessmentService.class);

    private RecoveryRecalculationService service;

    @AfterEach
    void tearDown() {
        service.stopBackgroundRecalculation();
    }

    private void createService(long delayMillis) {
        service = new RecoveryRecalculationService(
                assessments,
                mock(RecoveryAssessmentRepository.class),
                mock(SleepLogRepository.class),
                clock,
                new RecoveryLimits(90, clock),
                delayMillis);
    }

    private void nightSavedOn(LocalDate date) {
        service.handleDataChanged(new RecoveryDataChangedEvent(userId, date, ChangeType.SLEEP_CREATED));
    }

    @Test
    void aRecentNightIsRecalculatedImmediately() {
        createService(NEVER_DURING_THE_TEST);

        nightSavedOn(today.minusDays(1));

        verify(assessments).recalculateRange(userId, today.minusDays(1), today);
    }

    @Test
    void anOldNightIsNotRecalculatedInTheRequest() {
        createService(NEVER_DURING_THE_TEST);

        nightSavedOn(today.minusDays(30));

        verifyNoInteractions(assessments);
    }

    @Test
    void anOldNightIsRecalculatedInTheBackgroundInSmallBatches() {
        createService(0);

        nightSavedOn(today.minusDays(9));

        verify(assessments, timeout(5_000)).recalculateRange(userId, today.minusDays(9), today.minusDays(3));
        verify(assessments, timeout(5_000)).recalculateRange(userId, today.minusDays(2), today);
    }

    @Test
    void aFailedImmediateRecalculationIsRetriedInTheBackground() {
        createService(0);
        when(assessments.recalculateRange(any(), any(), any()))
                .thenThrow(new DataIntegrityViolationException("recalcul concurrent"))
                .thenReturn(null);

        // La nuit est deja enregistree : l'echec du calcul ne doit pas devenir une erreur 500.
        assertThatCode(() -> nightSavedOn(today)).doesNotThrowAnyException();

        verify(assessments, timeout(5_000).times(2)).recalculateRange(userId, today, today);
    }
}
