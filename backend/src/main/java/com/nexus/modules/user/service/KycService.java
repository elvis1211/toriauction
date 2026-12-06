package com.nexus.modules.user.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.user.domain.IdentityProfile;
import com.nexus.modules.user.dto.IdentityReviewRequest;
import com.nexus.modules.user.dto.IdentitySubmitRequest;
import com.nexus.modules.user.dto.KycProfileSummaryDTO;
import java.util.List;

public interface KycService {

    ApiResponse<IdentityProfile> submitIdentity(String userId, IdentitySubmitRequest req);

    ApiResponse<String> reviewIdentity(String staffId, IdentityReviewRequest req);

    ApiResponse<IdentityProfile> getMyIdentity(String userId);

    ApiResponse<List<KycProfileSummaryDTO>> listKycProfiles(String staffId, String status);
}
