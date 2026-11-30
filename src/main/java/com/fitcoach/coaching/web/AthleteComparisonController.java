package com.fitcoach.coaching.web;

import com.fitcoach.coaching.dto.AthleteComparisonResponse;
import com.fitcoach.coaching.service.AthleteComparisonService;
import com.fitcoach.common.security.AuthenticatedUsers;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Comparaison de la progression des athletes d'un coach. */
@RestController
@RequestMapping("/api/coaching/comparison")
@PreAuthorize("hasAuthority('COACH')")
public class AthleteComparisonController {

    private final AthleteComparisonService comparisonService;

    public AthleteComparisonController(AthleteComparisonService comparisonService) {
        this.comparisonService = comparisonService;
    }

    /** {@code weeks} (1 a 12, 4 par defaut) : duree de la periode, comparee a la periode precedente. */
    @GetMapping
    public AthleteComparisonResponse compare(
            Authentication authentication,
            @RequestParam(defaultValue = "" + AthleteComparisonService.DEFAULT_WEEKS) int weeks) {
        return comparisonService.compare(AuthenticatedUsers.id(authentication), weeks);
    }
}
