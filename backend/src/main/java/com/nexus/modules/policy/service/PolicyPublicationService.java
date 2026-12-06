package com.nexus.modules.policy.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.policy.domain.PolicyDocument;
import com.nexus.modules.policy.domain.PolicyVersion;
import com.nexus.modules.policy.repository.PolicyDocumentRepository;
import com.nexus.modules.policy.repository.PolicyVersionRepository;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class PolicyPublicationService {
    private final PolicyDocumentRepository documents;
    private final PolicyVersionRepository versions;
    private final UserRepository users;

    public PolicyPublicationService(PolicyDocumentRepository documents, PolicyVersionRepository versions,
                                    UserRepository users) {
        this.documents = documents;
        this.versions = versions;
        this.users = users;
    }

    public record Version(String tag, String content, String status, String draftedBy, String approvedBy,
                          String approvalNotes, Instant approvedAt, String publishedBy, Instant publishedAt) {
        static Version from(PolicyVersion v, String currentId) {
            String status = v.getStatus();
            if (v.getId().equals(currentId)) status = "CURRENT";
            else if (v.getPublishedAt() != null) status = "SUPERSEDED";
            else if (v.getDraftedBy() == null) status = "HISTORICAL";
            return new Version(v.getVersionTag(), v.getContentMd(), status, v.getDraftedBy(), v.getApprovedBy(),
                    v.getApprovalNotes(), v.getApprovedAt(), v.getPublishedBy(), v.getPublishedAt());
        }
    }

    @Transactional(readOnly = true)
    public List<Version> list(String code) {
        var document = documents.findByPolicyCode(code)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
        String current = versions.findLatestApprovedByPolicyCode(code).map(PolicyVersion::getId).orElse(null);
        return versions.findByPolicyIdOrderByCreatedAtDesc(document.getId()).stream()
                .map(version -> Version.from(version, current)).toList();
    }

    @Transactional
    public Version saveDraft(String actor, String code, String tag, String content) {
        requireAdmin(actor);
        PolicyDocument doc = lock(code);
        var version = versions.findByPolicyIdAndVersionTag(doc.getId(), tag).orElseGet(() -> {
            var created = new PolicyVersion(UUID.randomUUID().toString(), doc.getId(), tag, "DRAFT",
                    content, Instant.now(), null, null);
            created.setDraftedBy(actor);
            return created;
        });
        if (!"DRAFT".equals(version.getStatus()) || !actor.equals(version.getDraftedBy())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ người soạn có thể sửa bản nháp của mình.");
        }
        version.setContentMd(content);
        return Version.from(versions.save(version), null);
    }

    public enum Action { SUBMIT, APPROVE, PUBLISH }

    @Transactional
    public Version transition(String actor, String code, String tag, Action action, String notes) {
        requireAdmin(actor);
        var document = lock(code);
        var version = versions.findByPolicyIdAndVersionTag(document.getId(), tag)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
        if (version.getDraftedBy() == null) throw new BusinessException(ErrorCode.CONFLICT, "Phiên bản lịch sử chỉ dùng để tra cứu.");

        switch (action) {
            case SUBMIT -> {
                requireStatus(version, "DRAFT");
                if (!actor.equals(version.getDraftedBy())) throw new BusinessException(ErrorCode.ACCESS_DENIED);
                version.setStatus("PENDING_APPROVAL");
            }
            case APPROVE -> {
                requireStatus(version, "PENDING_APPROVAL");
                if (actor.equals(version.getDraftedBy())) {
                    throw new BusinessException(ErrorCode.ACCESS_DENIED, "Cần một quản trị viên khác phê duyệt bản này.");
                }
                if (notes == null || notes.isBlank()) {
                    throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy nhập căn cứ phê duyệt.");
                }
                version.setApprovedBy(actor);
                version.setApprovalNotes(notes.strip());
                version.setApprovedAt(Instant.now());
                version.setStatus("APPROVED");
            }
            case PUBLISH -> {
                requireStatus(version, "APPROVED");
                if (!actor.equals(version.getApprovedBy())) throw new BusinessException(ErrorCode.ACCESS_DENIED);
                if (version.getPublishedAt() != null) {
                    throw new BusinessException(ErrorCode.CONFLICT, "Phiên bản đã được công bố.");
                }
                Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
                version.setPublishedAt(now);
                version.setPublishedBy(actor);
                version.setEffectiveDate(now);
                return Version.from(version, version.getId());
            }
        }
        return Version.from(version, null);
    }

    private PolicyDocument lock(String code) {
        return documents.lockByCode(code).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
    }

    private void requireAdmin(String actor) {
        if (users.findById(actor).filter(user -> user.isActive() && user.getRoles().contains(Role.ADMIN)).isEmpty()) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED);
        }
    }

    private static void requireStatus(PolicyVersion version, String expected) {
        if (!expected.equals(version.getStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Phiên bản chưa ở bước phù hợp.");
        }
    }
}
