package com.nexus.modules.policy.service;

import com.nexus.modules.policy.dto.PolicyAcceptRequest;
import com.nexus.modules.policy.dto.PolicyDocumentDTO;
import com.nexus.modules.policy.dto.UserPolicyAcceptanceDTO;

import java.util.List;

public interface PolicyService {
    List<PolicyDocumentDTO> getAllPolicies();
    PolicyDocumentDTO getPolicyByCode(String policyCode);
    UserPolicyAcceptanceDTO acceptPolicy(String userId, PolicyAcceptRequest req, String ip, String userAgent);
    boolean hasAcceptedLatestPolicy(String userId, String policyCode);
    List<UserPolicyAcceptanceDTO> getUserAcceptances(String userId);
}
