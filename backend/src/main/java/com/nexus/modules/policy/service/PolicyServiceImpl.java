package com.nexus.modules.policy.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.policy.domain.PolicyDocument;
import com.nexus.modules.policy.domain.PolicyVersion;
import com.nexus.modules.policy.domain.UserPolicyAcceptance;
import com.nexus.modules.policy.dto.PolicyAcceptRequest;
import com.nexus.modules.policy.dto.PolicyDocumentDTO;
import com.nexus.modules.policy.dto.UserPolicyAcceptanceDTO;
import com.nexus.modules.policy.repository.PolicyDocumentRepository;
import com.nexus.modules.policy.repository.PolicyVersionRepository;
import com.nexus.modules.policy.repository.UserPolicyAcceptanceRepository;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class PolicyServiceImpl implements PolicyService {

    private static final Logger log = LoggerFactory.getLogger(PolicyServiceImpl.class);

    private final PolicyDocumentRepository documentRepository;
    private final PolicyVersionRepository versionRepository;
    private final UserPolicyAcceptanceRepository acceptanceRepository;
    private final UserRepository userRepository;

    public PolicyServiceImpl(PolicyDocumentRepository documentRepository,
                             PolicyVersionRepository versionRepository,
                             UserPolicyAcceptanceRepository acceptanceRepository,
                             UserRepository userRepository) {
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.acceptanceRepository = acceptanceRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PolicyDocumentDTO> getAllPolicies() {
        List<PolicyDocument> docs = documentRepository.findAll();
        List<PolicyDocumentDTO> result = new ArrayList<>();
        for (PolicyDocument doc : docs) {
            PolicyVersion latest = versionRepository.findLatestApprovedByPolicyCode(doc.getPolicyCode()).orElse(null);
            result.add(PolicyDocumentDTO.fromEntity(doc, latest));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyDocumentDTO getPolicyByCode(String policyCode) {
        PolicyDocument doc = documentRepository.findByPolicyCode(policyCode)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy chính sách: " + policyCode));
        PolicyVersion latest = versionRepository.findLatestApprovedByPolicyCode(policyCode)
                .orElse(null);
        return PolicyDocumentDTO.fromEntity(doc, latest);
    }

    @Override
    @Transactional
    public UserPolicyAcceptanceDTO acceptPolicy(String userId, PolicyAcceptRequest req, String ip, String userAgent) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));

        PolicyDocument doc = documentRepository.lockByCode(req.getPolicyCode())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy chính sách: " + req.getPolicyCode()));

        PolicyVersion version = versionRepository.findByPolicyIdAndVersionTag(doc.getId(), req.getVersionTag())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy phiên bản chính sách: " + req.getVersionTag()));

        if (versionRepository.findLatestApprovedByPolicyCode(doc.getPolicyCode())
                .filter(current -> current.getId().equals(version.getId())).isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ có thể chấp thuận các chính sách đã được phê duyệt chính thức.");
        }

        var previous = acceptanceRepository.findFirstByUserIdAndPolicyVersionId(userId, version.getId());
        if (previous.isPresent()) return UserPolicyAcceptanceDTO.fromEntity(previous.get());

        String primaryRole = user.getRoles().contains(Role.SELLER) ? "SELLER" : "BUYER";
        if (user.getRoles().contains(Role.STAFF)) primaryRole = "STAFF";
        if (user.getRoles().contains(Role.ADMIN)) primaryRole = "ADMIN";

        String id = UUID.randomUUID().toString();
        UserPolicyAcceptance acceptance = new UserPolicyAcceptance(
                id,
                userId,
                version.getId(),
                doc.getPolicyCode(),
                version.getVersionTag(),
                primaryRole,
                ip,
                userAgent,
                req.getAcceptanceContext() != null ? req.getAcceptanceContext() : "MANUAL_CONSENT"
        );

        UserPolicyAcceptance saved = acceptanceRepository.save(acceptance);
        log.info("User {} accepted policy {} version {} in context {}", userId, doc.getPolicyCode(), version.getVersionTag(), acceptance.getAcceptanceContext());
        return UserPolicyAcceptanceDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasAcceptedLatestPolicy(String userId, String policyCode) {
        PolicyVersion latest = versionRepository.findLatestApprovedByPolicyCode(policyCode).orElse(null);
        if (latest == null) {
            return false;
        }
        return acceptanceRepository.existsByUserIdAndPolicyCodeAndVersionTag(userId, policyCode, latest.getVersionTag());
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserPolicyAcceptanceDTO> getUserAcceptances(String userId) {
        List<UserPolicyAcceptance> list = acceptanceRepository.findByUserId(userId);
        return list.stream().map(UserPolicyAcceptanceDTO::fromEntity).toList();
    }
}
