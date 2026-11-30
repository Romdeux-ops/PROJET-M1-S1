package com.fitcoach.recovery.service;

import com.fitcoach.identity.api.WeightChanged;
import com.fitcoach.training.api.WorkoutChanged;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Les indicateurs de recuperation dependent du carnet d'entrainement et du poids, que d'autres modules
 * modifient. Une fois la modification validee en base, le recalcul est programme en arriere-plan : sans
 * cela les scores restaient perimes jusqu'a un clic sur « Actualiser ».
 */
@Component
class ExternalDataChangeListener {

    private final RecoveryRecalculationService recalculationService;

    ExternalDataChangeListener(RecoveryRecalculationService recalculationService) {
        this.recalculationService = recalculationService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onWorkoutChanged(WorkoutChanged event) {
        recalculationService.scheduleRecalculation(event.athleteId(), event.affectedFrom());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onWeightChanged(WeightChanged event) {
        recalculationService.scheduleRecalculation(event.userId(), event.measuredOn());
    }
}
