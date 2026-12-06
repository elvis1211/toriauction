package com.nexus.modules.auction.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.*;
import com.nexus.modules.auction.dto.*;
import com.nexus.modules.auction.repository.*;
import com.nexus.modules.consignment.domain.*;
import com.nexus.modules.consignment.dto.SchedulingEligibilityDTO;
import com.nexus.modules.consignment.repository.AppraisalProposalRepository;
import com.nexus.modules.consignment.repository.ConsignmentRequestRepository;
import com.nexus.modules.consignment.service.ConsignmentService;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class AuctionServiceImpl implements AuctionService {

    private static final Logger log = LoggerFactory.getLogger(AuctionServiceImpl.class);

    private final AuctionRepository auctionRepository;
    private final BidRepository bidRepository;
    private final DepositRepository depositRepository;
    private final AuctionExtensionRepository extensionRepository;
    private final WinnerPaymentObligationRepository obligationRepository;
    private final ConsignmentRequestRepository consignmentRequestRepository;
    private final AppraisalProposalRepository appraisalProposalRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;
    private final com.nexus.modules.user.repository.UserActionPermissionRepository actionPermissionRepository;
    private final ConsignmentService consignmentService;
    private final WalletService walletService;
    private final com.nexus.modules.policy.service.PolicyService policyService;

    public AuctionServiceImpl(
            AuctionRepository auctionRepository,
            BidRepository bidRepository,
            DepositRepository depositRepository,
            AuctionExtensionRepository extensionRepository,
            WinnerPaymentObligationRepository obligationRepository,
            ConsignmentRequestRepository consignmentRequestRepository,
            AppraisalProposalRepository appraisalProposalRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository,
            com.nexus.modules.user.repository.UserActionPermissionRepository actionPermissionRepository,
            ConsignmentService consignmentService,
            WalletService walletService,
            com.nexus.modules.policy.service.PolicyService policyService
    ) {
        this.auctionRepository = auctionRepository;
        this.bidRepository = bidRepository;
        this.depositRepository = depositRepository;
        this.extensionRepository = extensionRepository;
        this.obligationRepository = obligationRepository;
        this.consignmentRequestRepository = consignmentRequestRepository;
        this.appraisalProposalRepository = appraisalProposalRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
        this.actionPermissionRepository = actionPermissionRepository;
        this.consignmentService = consignmentService;
        this.walletService = walletService;
        this.policyService = policyService;
    }

    @Override
    public BigDecimal calculateMinimumIncrement(BigDecimal startPrice) {
        if (startPrice == null || startPrice.compareTo(BigDecimal.ZERO) <= 0) {
            return new BigDecimal("10000");
        }
        // BR-BID-01: 5% × Starting Price
        BigDecimal raw = startPrice.multiply(BigDecimal.valueOf(0.05));
        BigDecimal tenThousand = new BigDecimal("10000");

        if (raw.compareTo(tenThousand) < 0) {
            // Dưới 10.000đ: làm tròn lên bội số 1.000đ
            BigDecimal thousand = new BigDecimal("1000");
            BigDecimal divided = raw.divide(thousand, 0, RoundingMode.CEILING);
            return divided.multiply(thousand);
        } else {
            // Từ 10.000đ trở lên: làm tròn lên bội số 10.000đ
            BigDecimal divided = raw.divide(tenThousand, 0, RoundingMode.CEILING);
            return divided.multiply(tenThousand);
        }
    }

    @Override
    @Transactional
    public AuctionResponseDTO scheduleAuction(String staffUserId, AuctionCreateRequest req) {
        // RBAC: Chỉ nhân sự AUCTION mới được lên lịch
        boolean isAuctionStaff = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.AUCTION);
        if (!isAuctionStaff) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm AUCTION mới có quyền lên lịch phiên đấu giá.");
        }

        ConsignmentRequest cr = consignmentRequestRepository.lockById(req.getConsignmentRequestId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        // Xác minh toàn diện điều kiện lên lịch qua Scheduling Guard độc lập
        SchedulingEligibilityDTO guard = consignmentService.checkSchedulingEligibility(cr.getId());
        if (!guard.isEligible()) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Hồ sơ ký gửi chưa đủ điều kiện lên lịch đấu giá: " + String.join(", ", guard.getBlockers())
            );
        }

        if (!req.getEndsAt().isAfter(req.getOpensAt()) || !req.getEndsAt().isAfter(Instant.now())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Thời điểm kết thúc phải sau giờ mở phiên và còn ở tương lai.");
        }

        Product product = productRepository.findByIdForUpdate(cr.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND));
        List<Auction> history = auctionRepository.findAllByProductId(cr.getProductId());
        if (history.stream().anyMatch(a -> a.getStatus() != AuctionStatus.UNSOLD
                || !cr.getId().equals(a.getConsignmentRequestId()))) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể lập phiên mới hoặc đấu giá lại sau khi cùng hồ sơ kết thúc không bán được.");
        }
        if (history.isEmpty() && cr.getStatus() != ConsignmentStatus.FEE_PAID) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ chưa ở trạng thái có thể lập lịch lần đầu.");
        }

        AppraisalProposal proposal = appraisalProposalRepository
                .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy đề xuất giá đã duyệt."));

        BigDecimal minIncrement = calculateMinimumIncrement(proposal.getStartingPrice());

        String auctionId = UUID.randomUUID().toString();
        Auction auction = new Auction(
                auctionId,
                cr.getProductId(),
                cr.getId(),
                proposal.getStartingPrice(),
                proposal.getReservePrice(),
                proposal.getBuyNowPrice(),
                minIncrement,
                req.getOpensAt(),
                req.getEndsAt()
        );

        Auction saved = auctionRepository.save(auction);

        // Cập nhật trạng thái ConsignmentRequest sang SCHEDULED
        cr.setStatus(ConsignmentStatus.SCHEDULED);
        cr.setSchedulingEligible(true);
        consignmentRequestRepository.save(cr);

        String productName = product.getName();

        log.info("Auction {} scheduled successfully for product {} by staff {}", auctionId, cr.getProductId(), staffUserId);
        return AuctionResponseDTO.fromEntity(saved, productName, saved.getStartPrice(), saved.getStartPrice(), 0, true, false, staffUserId);
    }

    @Override
    @Transactional
    public AuctionResponseDTO activateAuction(String staffUserId, String auctionId) {
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));

        if (auction.getStatus() != AuctionStatus.SCHEDULED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể kích hoạt phiên đấu giá đang ở trạng thái SCHEDULED.");
        }

        Instant now = Instant.now();
        if (now.isBefore(auction.getOpensAt()) || !now.isBefore(auction.getEndsAt())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ được mở phiên trong thời gian đã lên lịch.");
        }

        auction.setStatus(AuctionStatus.LIVE);
        auction.setUpdatedAt(Instant.now());
        Auction saved = auctionRepository.save(auction);

        // Cập nhật hồ sơ ký gửi sang ACTIVE
        if (auction.getConsignmentRequestId() != null) {
            consignmentRequestRepository.findById(auction.getConsignmentRequestId()).ifPresent(cr -> {
                cr.setStatus(ConsignmentStatus.ACTIVE);
                consignmentRequestRepository.save(cr);
            });
        }

        Product product = productRepository.findById(saved.getProductId()).orElse(null);
        String productName = product != null ? product.getName() : "Vật phẩm đấu giá";

        log.info("Auction {} activated to LIVE state", auctionId);
        return AuctionResponseDTO.fromEntity(saved, productName, saved.getStartPrice(), saved.getStartPrice(), 0, true, false, staffUserId);
    }

    @Override
    @Transactional
    public DepositResponseDTO lockDeposit(String buyerId, String auctionId) {
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));

        Instant now = Instant.now();
        if (auction.getStatus() != AuctionStatus.LIVE || now.isBefore(auction.getOpensAt())
                || !now.isBefore(auction.getEndsAt())) {
            throw new BusinessException(ErrorCode.AUCTION_NOT_IN_LIVE_WINDOW, "Chỉ có thể đặt cọc trong thời gian phiên đang diễn ra.");
        }

        // Kiểm tra tài khoản Buyer và quyền hạn
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));

        // Chặn Người bán tự đặt cọc trên sản phẩm của mình (SHILL BIDDING)
        Product product = productRepository.findById(auction.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));
        if (product.getSellerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.SHILL_BIDDING_FORBIDDEN, "Người bán không được phép tham gia đặt cọc hoặc đấu giá trên vật phẩm của chính mình.");
        }

        // Quy tắc Akatsuki v0.7: Seller không được phép tham gia đấu giá trên bất kỳ phiên nào
        if (!buyer.getRoles().contains(com.nexus.modules.user.domain.Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người bán (Seller) không có quyền tham gia đặt cọc đấu giá trên Torii.");
        }

        // Kiểm tra chấp thuận Quy chế đấu giá (AUCTION_RULES)
        if (policyService != null && !policyService.hasAcceptedLatestPolicy(buyerId, "AUCTION_RULES")) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn cần đọc và chấp thuận Quy chế tham gia đấu giá trực tuyến (AUCTION_RULES) trước khi đặt cọc.");
        }

        if (buyer.getBuyerScore() < 50) {
            throw new BusinessException(ErrorCode.REPUTATION_TOO_LOW_FOR_AUCTION, "Điểm uy tín dưới 50, tài khoản bị tạm dừng quyền đặt cọc đấu giá.");
        }

        // BR-DEP-01: Cọc đúng 10% Starting Price
        BigDecimal depositAmount = auction.getStartPrice().multiply(BigDecimal.valueOf(0.10)).setScale(2, RoundingMode.HALF_UP);

        // Idempotency: Kiểm tra nếu đã có bản ghi LOCKED thì trả về, không trừ tiền hai lần
        Optional<Deposit> existingOpt = depositRepository.findByAuctionIdAndBuyerId(auctionId, buyerId);
        if (existingOpt.isPresent() && existingOpt.get().getStatus() == DepositStatus.LOCKED) {
            log.info("Buyer {} already has locked deposit for auction {}. Idempotent return.", buyerId, auctionId);
            return DepositResponseDTO.fromEntity(existingOpt.get());
        }

        // Khóa tiền trong Ledger ví
        walletService.lockDeposit(buyerId, auctionId, depositAmount);

        Deposit deposit;
        if (existingOpt.isPresent()) {
            deposit = existingOpt.get();
            deposit.setStatus(DepositStatus.LOCKED);
            deposit.setAmount(depositAmount);
        } else {
            String depositId = UUID.randomUUID().toString();
            deposit = new Deposit(depositId, auctionId, buyerId, depositAmount);
        }

        Deposit saved = depositRepository.save(deposit);
        log.info("Locked deposit {} VND for buyer {} in auction {}", depositAmount, buyerId, auctionId);
        return DepositResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public BidResponseDTO placeManualBid(String buyerId, String auctionId, BidCreateRequest req, Instant testTime) {
        // Khóa bi quan hàng Auction để chống race condition giữa hai Bid đồng thời
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));
        Instant now = testTime != null ? testTime : Instant.now();

        // Kiểm tra trạng thái LIVE và khung thời gian Server
        if (auction.getStatus() != AuctionStatus.LIVE || now.isBefore(auction.getOpensAt()) || !now.isBefore(auction.getEndsAt())) {
            throw new BusinessException(ErrorCode.AUCTION_NOT_IN_LIVE_WINDOW, "Phiên đấu giá chưa mở hoặc đã kết thúc thời gian trả giá.");
        }

        // Chặn Seller tự Bid trên sản phẩm của mình
        Product product = productRepository.findById(auction.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));
        if (product.getSellerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.SHILL_BIDDING_FORBIDDEN, "Người bán không được phép tham gia đặt giá trên vật phẩm của chính mình.");
        }

        // Chặn Seller tham gia đấu giá (Akatsuki v0.7)
        User bidder = userRepository.findById(buyerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));
        if (bidder.getRoles().contains(com.nexus.modules.user.domain.Role.SELLER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người bán (Seller) không có quyền tham gia trả giá đấu giá trên Torii.");
        }

        // Bắt buộc Buyer phải có khoản cọc hợp lệ (status = LOCKED)
        boolean hasLockedDeposit = depositRepository.existsByAuctionIdAndBuyerIdAndStatus(auctionId, buyerId, DepositStatus.LOCKED);
        if (!hasLockedDeposit) {
            throw new BusinessException(
                    ErrorCode.INSUFFICIENT_DEPOSIT_BALANCE,
                    "Bạn chưa đặt cọc tham gia phiên đấu giá này (Yêu cầu đặt cọc 10% giá khởi điểm)."
            );
        }

        // Chuyển hướng nếu Bid >= Buy Now Price
        if (auction.getBuyNowPrice() != null && req.getAmount().compareTo(auction.getBuyNowPrice()) >= 0) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Mức giá đặt (" + req.getAmount() + " VNĐ) bằng hoặc cao hơn Giá mua ngay (" +
                            auction.getBuyNowPrice() + " VNĐ). Vui lòng sử dụng tính năng Mua Ngay (Buy Now) để chốt phiên trực tiếp."
            );
        }

        // Tính toán mức giá tối thiểu hợp lệ (Min Bid)
        Optional<Bid> highestBidOpt = bidRepository.findTopByAuctionIdOrderByAmountDesc(auctionId);
        BigDecimal minValidBid;
        if (highestBidOpt.isEmpty()) {
            minValidBid = auction.getStartPrice();
        } else {
            Bid highest = highestBidOpt.get();
            if (highest.getBuyerId().equals(buyerId)) {
                throw new BusinessException(ErrorCode.HIGHEST_BIDDER_CANNOT_OUTBID_SELF, "Bạn đang là người trả giá cao nhất, không thể tự đặt giá đè lên chính mình.");
            }
            minValidBid = highest.getAmount().add(auction.getMinIncrement());
        }

        if (req.getAmount().compareTo(minValidBid) < 0) {
            throw new BusinessException(
                    ErrorCode.BID_AMOUNT_BELOW_MINIMUM,
                    "Mức giá đặt (" + req.getAmount() + " VNĐ) phải lớn hơn hoặc bằng mức giá hợp lệ tối thiểu (" + minValidBid + " VNĐ)."
            );
        }

        // Idempotency check cho Bid
        String idempotencyKey = req.getIdempotencyKey() != null ? req.getIdempotencyKey() : UUID.randomUUID().toString();
        if (bidRepository.existsByIdempotencyKey(idempotencyKey)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Yêu cầu đặt giá trùng lặp đã được tiếp nhận.");
        }

        // Ghi nhận Bid mới vào DB
        String bidId = UUID.randomUUID().toString();
        Bid bid = new Bid(bidId, auctionId, buyerId, req.getAmount(), idempotencyKey);
        bid.setBidAt(now);
        Bid savedBid = bidRepository.save(bid);

        // BR-BID-02: Quy tắc Anti-sniping chuẩn 10 phút cuối + 3 phút (KHÔNG dùng 30s)
        Duration remaining = Duration.between(now, auction.getEndsAt());
        if (remaining.isPositive() && remaining.compareTo(Duration.ofMinutes(10)) <= 0) {
            Instant newEndsAt = auction.getEndsAt().plusSeconds(180); // Gia hạn đúng 3 phút
            Instant oldEndsAt = auction.getEndsAt();

            auction.setEndsAt(newEndsAt);
            auction.setExtensionCount(auction.getExtensionCount() + 1);

            String extId = UUID.randomUUID().toString();
            AuctionExtension ext = new AuctionExtension(extId, auctionId, savedBid.getId(), 180, oldEndsAt, newEndsAt);
            extensionRepository.save(ext);

            log.info("Anti-sniping triggered for auction {}: Bid placed at {} within 10m window. Extended from {} to {} (+3m)",
                    auctionId, now, oldEndsAt, newEndsAt);
        }

        auction.setUpdatedAt(now);
        auctionRepository.save(auction);

        User buyer = userRepository.findById(buyerId).orElse(null);
        String buyerName = buyer != null ? buyer.getName() : "Người tham gia";

        log.info("Valid manual bid {} VND placed by buyer {} on auction {}", req.getAmount(), buyerId, auctionId);
        return BidResponseDTO.fromEntity(savedBid, buyerName, buyerId);
    }

    @Override
    @Transactional
    public AuctionResponseDTO buyNow(String buyerId, String auctionId, BuyNowRequest req, Instant testTime) {
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));
        Instant now = testTime != null ? testTime : Instant.now();

        if (auction.getStatus() != AuctionStatus.LIVE || now.isBefore(auction.getOpensAt()) || !now.isBefore(auction.getEndsAt())) {
            throw new BusinessException(ErrorCode.AUCTION_NOT_IN_LIVE_WINDOW, "Phiên đấu giá chưa mở hoặc đã kết thúc.");
        }

        if (auction.getBuyNowPrice() == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Phiên đấu giá này không hỗ trợ tính năng Mua Ngay.");
        }

        Product product = productRepository.findById(auction.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));
        if (product.getSellerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.SELF_PURCHASE_FORBIDDEN, "Người bán không được phép Mua Ngay vật phẩm của chính mình.");
        }

        // Chặn Seller Mua Ngay (Akatsuki v0.7)
        User buyerUser = userRepository.findById(buyerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));
        if (!buyerUser.getRoles().contains(com.nexus.modules.user.domain.Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người bán (Seller) không có quyền thực hiện mua ngay phiên đấu giá trên Torii.");
        }

        boolean hasLockedDeposit = depositRepository.existsByAuctionIdAndBuyerIdAndStatus(auctionId, buyerId, DepositStatus.LOCKED);
        if (!hasLockedDeposit) {
            throw new BusinessException(ErrorCode.INSUFFICIENT_DEPOSIT_BALANCE, "Bạn cần đặt cọc trước khi thực hiện Mua Ngay.");
        }

        // Đóng phiên đấu giá atomically, ghi nhận Winner ngay lập tức
        auction.setStatus(AuctionStatus.SOLD);
        auction.setWinnerId(buyerId);
        auction.setFinalPrice(auction.getBuyNowPrice());
        auction.setPayBy(now.plus(Duration.ofHours(24)));
        auction.setUpdatedAt(now);
        Auction saved = auctionRepository.save(auction);

        // Tạo bid Mua ngay
        String bidId = UUID.randomUUID().toString();
        Bid buyNowBid = new Bid(bidId, auctionId, buyerId, auction.getBuyNowPrice(), "BUYNOW-" + UUID.randomUUID());
        buyNowBid.setBidAt(now);
        bidRepository.save(buyNowBid);

        // Tạo nghĩa vụ thanh toán của Winner (24 giờ)
        BigDecimal depositCredited = auction.getStartPrice().multiply(BigDecimal.valueOf(0.10)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal remainingAmount = auction.getBuyNowPrice().subtract(depositCredited);

        String obligationId = UUID.randomUUID().toString();
        WinnerPaymentObligation obligation = new WinnerPaymentObligation(
                obligationId,
                auctionId,
                buyerId,
                auction.getBuyNowPrice(),
                depositCredited,
                remainingAmount,
                auction.getPayBy()
        );
        obligationRepository.save(obligation);

        // Hoàn cọc cho tất cả những người tham gia khác
        List<Deposit> losingDeposits = depositRepository.findByAuctionIdAndStatus(auctionId, DepositStatus.LOCKED);
        for (Deposit d : losingDeposits) {
            if (!d.getBuyerId().equals(buyerId)) {
                d.setStatus(DepositStatus.RETURNED);
                depositRepository.save(d);
                walletService.releaseDeposit(d.getBuyerId(), auctionId, d.getAmount());
            }
        }

        log.info("Auction {} closed via BUY NOW by buyer {} for {} VND", auctionId, buyerId, auction.getBuyNowPrice());
        return AuctionResponseDTO.fromEntity(saved, product.getName(), saved.getFinalPrice(), saved.getFinalPrice(),
                bidRepository.countByAuctionId(auctionId), true, true, buyerId);
    }

    private void recordUnsoldConsignment(Auction auction) {
        refundAllDeposits(auction.getId());
        if (auction.getConsignmentRequestId() != null) {
            consignmentRequestRepository.lockById(auction.getConsignmentRequestId()).ifPresent(cr -> {
                cr.setStatus(ConsignmentStatus.UNSOLD);
                cr.setSchedulingEligible(false);
            });
        }
    }

    @Override
    @Transactional
    public AuctionResponseDTO closeAuction(String auctionId, Instant testTime) {
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));
        Instant now = testTime != null ? testTime : Instant.now();

        if (auction.getStatus() != AuctionStatus.LIVE) {
            // Đã được đóng trước đó (idempotent return)
            Product product = productRepository.findById(auction.getProductId()).orElse(null);
            String prodName = product != null ? product.getName() : "Vật phẩm";
            return AuctionResponseDTO.fromEntity(auction, prodName, auction.getFinalPrice(), BigDecimal.ZERO,
                    bidRepository.countByAuctionId(auctionId), false, false, null);
        }

        if (now.isBefore(auction.getEndsAt())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể chốt phiên sau khi hết thời gian trả giá.");
        }

        Optional<Bid> highestBidOpt = bidRepository.findTopByAuctionIdOrderByAmountDesc(auctionId);
        Product product = productRepository.findById(auction.getProductId()).orElse(null);
        String prodName = product != null ? product.getName() : "Vật phẩm";

        if (highestBidOpt.isEmpty()) {
            // Không có ai bid -> UNSOLD
            auction.setStatus(AuctionStatus.UNSOLD);
            auction.setUpdatedAt(now);
            Auction saved = auctionRepository.save(auction);

            // Hoàn cọc cho tất cả người tham gia
            recordUnsoldConsignment(saved);

            log.info("Auction {} closed as UNSOLD (no bids received)", auctionId);
            return AuctionResponseDTO.fromEntity(saved, prodName, saved.getStartPrice(), saved.getStartPrice(), 0, false, false, null);
        }

        Bid highestBid = highestBidOpt.get();

        // Kiểm tra với Reserve Price (Giá bảo lưu nội bộ)
        if (highestBid.getAmount().compareTo(auction.getReservePrice()) < 0) {
            // Chưa đạt giá bảo lưu -> UNSOLD
            auction.setStatus(AuctionStatus.UNSOLD);
            auction.setUpdatedAt(now);
            Auction saved = auctionRepository.save(auction);

            // Hoàn cọc cho toàn bộ người tham gia (bao gồm cả Highest Bidder)
            recordUnsoldConsignment(saved);

            log.info("Auction {} closed as UNSOLD (Highest bid {} < Reserve price {})",
                    auctionId, highestBid.getAmount(), auction.getReservePrice());
            return AuctionResponseDTO.fromEntity(saved, prodName, highestBid.getAmount(), highestBid.getAmount(),
                    bidRepository.countByAuctionId(auctionId), false, false, null);
        }

        // Đạt giá bảo lưu -> SOLD
        auction.setStatus(AuctionStatus.SOLD);
        auction.setWinnerId(highestBid.getBuyerId());
        auction.setFinalPrice(highestBid.getAmount());
        auction.setPayBy(now.plus(Duration.ofHours(24)));
        auction.setUpdatedAt(now);
        Auction saved = auctionRepository.save(auction);

        // Tạo Winner Payment Obligation
        BigDecimal depositCredited = auction.getStartPrice().multiply(BigDecimal.valueOf(0.10)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal remainingAmount = highestBid.getAmount().subtract(depositCredited);

        String obligationId = UUID.randomUUID().toString();
        WinnerPaymentObligation obligation = new WinnerPaymentObligation(
                obligationId,
                auctionId,
                highestBid.getBuyerId(),
                highestBid.getAmount(),
                depositCredited,
                remainingAmount,
                auction.getPayBy()
        );
        obligationRepository.save(obligation);

        // Hoàn cọc cho tất cả người thua cuộc; giữ cọc của Winner
        List<Deposit> deposits = depositRepository.findByAuctionIdAndStatus(auctionId, DepositStatus.LOCKED);
        for (Deposit d : deposits) {
            if (!d.getBuyerId().equals(highestBid.getBuyerId())) {
                d.setStatus(DepositStatus.RETURNED);
                depositRepository.save(d);
                walletService.releaseDeposit(d.getBuyerId(), auctionId, d.getAmount());
            }
        }

        log.info("Auction {} closed successfully. WINNER: {} with final price: {} VND",
                auctionId, highestBid.getBuyerId(), highestBid.getAmount());
        return AuctionResponseDTO.fromEntity(saved, prodName, saved.getFinalPrice(), saved.getFinalPrice(),
                bidRepository.countByAuctionId(auctionId), true, true, highestBid.getBuyerId());
    }

    private void refundAllDeposits(String auctionId) {
        List<Deposit> deposits = depositRepository.findByAuctionIdAndStatus(auctionId, DepositStatus.LOCKED);
        for (Deposit d : deposits) {
            d.setStatus(DepositStatus.RETURNED);
            depositRepository.save(d);
            walletService.releaseDeposit(d.getBuyerId(), auctionId, d.getAmount());
        }
    }

    @Override
    @Transactional
    public AuctionResponseDTO cancelAuction(String staffUserId, String auctionId, AuctionCancelRequest req) {
        boolean isAuctionStaff = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.AUCTION);
        if (!isAuctionStaff) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm AUCTION (quyền AUCTION_CANCEL) mới có quyền hủy phiên đấu giá.");
        }
        var revokedPerm = actionPermissionRepository.findByUserIdAndPermissionCode(staffUserId, "AUCTION_CANCEL");
        if (revokedPerm.isPresent() && revokedPerm.get().isRevoked()) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Quyền AUCTION_CANCEL của bạn đã bị thu hồi.");
        }

        if (req == null || req.getReason() == null || req.getReason().trim().length() < 10) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Lý do hủy phiên đấu giá bắt buộc và phải có độ dài tối thiểu 10 ký tự.");
        }

        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));

        if (auction.getStatus() == AuctionStatus.SOLD || auction.getStatus() == AuctionStatus.DEFAULTED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể hủy phiên đấu giá đã kết thúc thành công hoặc đã quyết toán.");
        }

        Instant now = Instant.now();
        auction.setStatus(AuctionStatus.CANCELLED);
        auction.setCancelReason(req.getReason());
        auction.setCancelledBy(staffUserId);
        auction.setCancelledAt(now);
        auction.setUpdatedAt(now);
        Auction saved = auctionRepository.save(auction);

        // Hoàn cọc cho toàn bộ người tham gia
        refundAllDeposits(auctionId);

        Product product = productRepository.findById(saved.getProductId()).orElse(null);
        String prodName = product != null ? product.getName() : "Vật phẩm";

        log.warn("Auction {} CANCELLED by staff {} (AUCTION_CANCEL). Reason: {}. Evidence: {}",
                auctionId, staffUserId, req.getReason(), req.getEvidenceUrl());
        return AuctionResponseDTO.fromEntity(saved, prodName, saved.getStartPrice(), saved.getStartPrice(),
                bidRepository.countByAuctionId(auctionId), true, false, staffUserId);
    }

    @org.springframework.beans.factory.annotation.Value("${torii.test-carrier:false}")
    private boolean isolatedTestMode;
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.core.env.Environment runtime;

    @Override
    @Transactional
    public WinnerPaymentResponseDTO recordWinnerPayment(String staffUserId, String auctionId, BigDecimal amount, String note) {
        if (!isolatedTestMode || !runtime.matchesProfiles("test")) throw new BusinessException(ErrorCode.CONFLICT,
                "Thanh toán Winner cần xác nhận từ nhà cung cấp.");
        // Chỉ FINANCE Staff mới có quyền ghi nhận thanh toán
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm FINANCE mới có quyền xác nhận thanh toán của Winner.");
        }

        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));

        WinnerPaymentObligation obligation = obligationRepository.findByAuctionId(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nghĩa vụ thanh toán của phiên."));

        if (obligation.getStatus() != ObligationStatus.PENDING) {
            throw new BusinessException(ErrorCode.CONFLICT, "Nghĩa vụ thanh toán này đã được xử lý (Status: " + obligation.getStatus() + ").");
        }

        obligation.setStatus(ObligationStatus.PAID);
        obligation.setPaidAt(Instant.now());
        WinnerPaymentObligation saved = obligationRepository.save(obligation);

        auction.setPaid(true);
        auctionRepository.save(auction);

        // Chuyển khoản cọc sang trạng thái APPLIED
        depositRepository.findByAuctionIdAndBuyerId(auctionId, auction.getWinnerId()).ifPresent(d -> {
            d.setStatus(DepositStatus.APPLIED);
            depositRepository.save(d);
            walletService.applyDeposit(auction.getWinnerId(), auctionId, d.getAmount());
        });

        log.info("Winner payment recorded for auction {} by finance staff {}. Amount: {} VND", auctionId, staffUserId, amount);
        return WinnerPaymentResponseDTO.fromEntity(saved);
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.OrderRepository winnerOrders;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.PaymentAttemptRepository winnerAttempts;

    @Override
    @Transactional
    public WinnerPaymentResponseDTO processWinnerDefault(String staffUserId, String auctionId, String note, Instant testTime) {
        // Chỉ FINANCE Staff mới có quyền xử lý bùng cọc
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm FINANCE mới có quyền xử lý bùng cọc.");
        }

        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));
        Instant now = testTime != null ? testTime : Instant.now();

        WinnerPaymentObligation obligation = obligationRepository.findByAuctionId(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nghĩa vụ thanh toán của phiên."));

        if (obligation.getStatus() != ObligationStatus.PENDING) {
            throw new BusinessException(ErrorCode.CONFLICT, "Nghĩa vụ thanh toán này không ở trạng thái PENDING.");
        }

        if (now.isBefore(obligation.getPaymentDeadline())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chưa hết thời hạn 24 giờ thanh toán (Hạn: " + obligation.getPaymentDeadline() + ").");
        }

        if (winnerOrders.findByAuctionIdOrderByCreatedAtDesc(auctionId).stream()
                .flatMap(order -> winnerAttempts.findByOrderIdOrderByCreatedAtDesc(order.getId()).stream())
                .anyMatch(attempt -> "PENDING".equals(attempt.getStatus()) || attempt.isReviewRequired())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Cần đối soát thanh toán trước khi xử lý tiền cọc.");
        }

        // BR-AUC-05: Nếu nguyên nhân lỗi do cổng thanh toán hoặc hệ thống, không tự động áp dụng chế tài
        if (note != null && (note.toUpperCase().contains("GATEWAY_ERROR") || note.toUpperCase().contains("SYSTEM_ERROR") || note.toUpperCase().contains("UNRESOLVED"))) {
            auction.setDefaultCause("SYSTEM");
            auction.setDefaultNote("Tạm hoãn chế tài: Cần xác minh sự cố cổng thanh toán hoặc hệ thống (BR-AUC-05).");
            auctionRepository.save(auction);
            throw new BusinessException(ErrorCode.CONFLICT, "Phát hiện lỗi kỹ thuật/cổng thanh toán (BR-AUC-05). Chuyển hồ sơ cho Staff xác minh chứng từ, không tự động áp dụng chế tài bùng cọc.");
        }

        Product product = productRepository.findById(auction.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));

        Deposit deposit = depositRepository.findByAuctionIdAndBuyerId(auctionId, auction.getWinnerId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khoản cọc của Winner."));

        // BR-REP-01: Phân bổ cọc 70% Người bán, 30% Sàn
        BigDecimal totalDeposit = deposit.getAmount();
        BigDecimal sellerComp = totalDeposit.multiply(new BigDecimal("0.70")).setScale(0, RoundingMode.HALF_UP);
        BigDecimal platformFee = totalDeposit.subtract(sellerComp);

        obligation.setStatus(ObligationStatus.DEFAULTED);
        obligation.setForfeitedAt(now);
        obligation.setSellerCompensationAmount(sellerComp);
        obligation.setPlatformFeeAmount(platformFee);
        WinnerPaymentObligation saved = obligationRepository.save(obligation);

        // Cập nhật Auction
        auction.setStatus(AuctionStatus.DEFAULTED);
        auction.setDefaultCause("BUYER");
        auction.setDefaultNote(note != null ? note : "Quá hạn 24h không thanh toán");
        auction.setUpdatedAt(now);
        auctionRepository.save(auction);

        // Tịch thu cọc trong ledger và chuyển 70% cho Seller
        deposit.setStatus(DepositStatus.FORFEITED);
        depositRepository.save(deposit);
        walletService.forfeitDeposit(auction.getWinnerId(), product.getSellerId(), auctionId, totalDeposit);

        // Trừ 20 điểm uy tín của Buyer vi phạm (idempotent)
        walletService.deductBuyerReputation(auction.getWinnerId(), 20, "WINNER_DEFAULT_FORFEIT", auctionId);

        log.warn("Winner {} defaulted on auction {}. Deposit {} forfeited (Seller: {}, Platform: {}). Reputation -20",
                auction.getWinnerId(), auctionId, totalDeposit, sellerComp, platformFee);
        return WinnerPaymentResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuctionResponseDTO getAuctionDetail(String auctionId, String currentUserId) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));

        Product product = productRepository.findById(auction.getProductId()).orElse(null);
        String prodName = product != null ? product.getName() : "Vật phẩm";

        Optional<Bid> highestBidOpt = bidRepository.findTopByAuctionIdOrderByAmountDesc(auctionId);
        BigDecimal highest = highestBidOpt.map(Bid::getAmount).orElse(auction.getStartPrice());
        BigDecimal nextMin = highestBidOpt.isEmpty() ? auction.getStartPrice() : highest.add(auction.getMinIncrement());

        boolean isStaffOrSeller = currentUserId != null && (
                staffGroupMembershipRepository.existsByUserIdAndGroupCode(currentUserId, StaffGroup.AUCTION) ||
                        (product != null && product.getSellerId().equals(currentUserId))
        );

        boolean userDeposited = currentUserId != null &&
                depositRepository.existsByAuctionIdAndBuyerIdAndStatus(auctionId, currentUserId, DepositStatus.LOCKED);

        return AuctionResponseDTO.fromEntity(auction, prodName, highest, nextMin,
                bidRepository.countByAuctionId(auctionId), isStaffOrSeller, userDeposited, currentUserId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuctionResponseDTO> getAuctions(AuctionStatus status, String currentUserId) {
        List<Auction> list = status != null ? auctionRepository.findByStatusOrderByOpensAtAsc(status) : auctionRepository.findAll();
        List<AuctionResponseDTO> result = new ArrayList<>();
        for (Auction a : list) {
            Product product = productRepository.findById(a.getProductId()).orElse(null);
            String prodName = product != null ? product.getName() : "Vật phẩm";
            Optional<Bid> highest = bidRepository.findTopByAuctionIdOrderByAmountDesc(a.getId());
            BigDecimal h = highest.map(Bid::getAmount).orElse(a.getStartPrice());
            BigDecimal nextMin = highest.isEmpty() ? a.getStartPrice() : h.add(a.getMinIncrement());

            boolean isStaffOrSeller = currentUserId != null && (
                    staffGroupMembershipRepository.existsByUserIdAndGroupCode(currentUserId, StaffGroup.AUCTION) ||
                            (product != null && product.getSellerId().equals(currentUserId))
            );

            boolean userDeposited = currentUserId != null &&
                    depositRepository.existsByAuctionIdAndBuyerIdAndStatus(a.getId(), currentUserId, DepositStatus.LOCKED);

            result.add(AuctionResponseDTO.fromEntity(a, prodName, h, nextMin,
                    bidRepository.countByAuctionId(a.getId()), isStaffOrSeller, userDeposited, currentUserId));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<BidResponseDTO> getAuctionBids(String auctionId, String currentUserId) {
        List<Bid> bids = bidRepository.findByAuctionIdOrderByAmountDesc(auctionId);
        List<BidResponseDTO> result = new ArrayList<>();
        for (Bid b : bids) {
            User buyer = userRepository.findById(b.getBuyerId()).orElse(null);
            String name = buyer != null ? buyer.getName() : "Khách";
            result.add(BidResponseDTO.fromEntity(b, name, currentUserId));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DepositResponseDTO> getBuyerDeposits(String buyerId, Pageable pageable) {
        Page<Deposit> deposits = depositRepository.findByBuyerIdOrderByCreatedAtDescIdDesc(buyerId, pageable);
        var returned = deposits.stream().filter(d -> d.getStatus() == DepositStatus.RETURNED).map(Deposit::getAuctionId).toList();
        Set<String> verified = returned.isEmpty() ? Set.of() : new HashSet<>(depositRepository.findVerifiedReleaseAuctionIds(buyerId, returned));
        return deposits.map(d -> {
            var dto = DepositResponseDTO.fromEntity(d);
            if (d.getStatus() == DepositStatus.RETURNED) dto.setReleaseVerified(verified.contains(d.getAuctionId()));
            return dto;
        });
    }
}
