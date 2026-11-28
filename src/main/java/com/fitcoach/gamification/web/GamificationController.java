package com.fitcoach.gamification.web;

import com.fitcoach.common.security.AuthenticatedUsers;
import com.fitcoach.gamification.dto.BadgeResponse;
import com.fitcoach.gamification.dto.GamificationProfileResponse;
import com.fitcoach.gamification.dto.LeaderboardEntryResponse;
import com.fitcoach.gamification.dto.ChallengeResponse;
import com.fitcoach.gamification.service.ChallengeService;
import com.fitcoach.gamification.service.GamificationService;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/gamification")
public class GamificationController {

    private final GamificationService gamificationService;
    private final ChallengeService challengeService;

    public GamificationController(GamificationService gamificationService, ChallengeService challengeService) {
        this.gamificationService = gamificationService;
        this.challengeService = challengeService;
    }

    @GetMapping("/me")
    public GamificationProfileResponse me(Authentication authentication) {
        return gamificationService.profile(AuthenticatedUsers.id(authentication));
    }

    /** Defis de la semaine et du mois en cours, avec l'avancement de l'athlete. */
    @GetMapping("/challenges")
    public List<ChallengeResponse> challenges(Authentication authentication) {
        return challengeService.list(AuthenticatedUsers.id(authentication));
    }

    @GetMapping("/badges")
    public List<BadgeResponse> badges() {
        return gamificationService.catalog();
    }

    @GetMapping("/leaderboard")
    public List<LeaderboardEntryResponse> leaderboard(Authentication authentication) {
        return gamificationService.leaderboard(AuthenticatedUsers.id(authentication));
    }
}
