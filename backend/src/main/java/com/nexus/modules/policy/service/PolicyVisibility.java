package com.nexus.modules.policy.service;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.Role;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class PolicyVisibility {
    private static final Set<String> PUBLIC = Set.of("TERMS_OF_SERVICE", "PRIVACY_POLICY", "AUCTION_RULES");
    private static final Set<String> SHARED = Set.of("SHIPPING_POLICY", "RETURN_POLICY", "DISPUTE_POLICY", "SANCTION_POLICY");
    private static final Set<String> BUYER = Set.of("BUYER_RULES", "PAYMENT_POLICY", "CANCELLATION_POLICY");
    private static final Set<String> SELLER = Set.of("SELLER_RULES", "CONSIGNMENT_POLICY");
    private static final Map<String, StaffGroup> INTERNAL = Map.of(
            "INTERNAL_REVIEW", StaffGroup.REVIEW, "INTERNAL_AUCTION", StaffGroup.AUCTION,
            "INTERNAL_OPERATIONS", StaffGroup.OPERATIONS, "INTERNAL_SUPPORT", StaffGroup.SUPPORT,
            "INTERNAL_FINANCE", StaffGroup.FINANCE);

    private final StaffGroupMembershipRepository groups;

    public PolicyVisibility(StaffGroupMembershipRepository groups) {
        this.groups = groups;
    }

    public static List<String> registrationCodes(Role role) {
        return role == Role.SELLER
                ? List.of("TERMS_OF_SERVICE", "PRIVACY_POLICY", "SELLER_RULES", "CONSIGNMENT_POLICY")
                : List.of("TERMS_OF_SERVICE", "PRIVACY_POLICY", "BUYER_RULES");
    }

    public boolean canRead(String code, String userId, Set<Role> roles) {
        if (PUBLIC.contains(code)) return true;
        if (roles.contains(Role.ADMIN)) return true;
        if (roles.contains(Role.STAFF)) {
            StaffGroup group = INTERNAL.get(code);
            return group != null && groups.existsByUserIdAndGroupCode(userId, group);
        }
        return roles.contains(Role.BUYER) && (SHARED.contains(code) || BUYER.contains(code))
                || roles.contains(Role.SELLER) && (SHARED.contains(code) || SELLER.contains(code));
    }
}
