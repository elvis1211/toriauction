package com.nexus.modules.auction.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.*;
import com.nexus.modules.auction.dto.WalletResponseDTO;
import com.nexus.modules.auction.repository.ReputationLogRepository;
import com.nexus.modules.auction.repository.WalletRepository;
import com.nexus.modules.auction.repository.WalletTransactionRepository;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.math.RoundingMode;
import java.util.UUID;

@Service
public class WalletServiceImpl implements WalletService {

    private static final Logger log = LoggerFactory.getLogger(WalletServiceImpl.class);

    @Value("${nexus.wallet.allow-direct-topup:false}")
    private boolean allowDirectTopup;
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.core.env.Environment runtime;

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final ReputationLogRepository reputationLogRepository;
    private final UserRepository userRepository;

    public WalletServiceImpl(
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository,
            ReputationLogRepository reputationLogRepository,
            UserRepository userRepository
    ) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.reputationLogRepository = reputationLogRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public Wallet getOrCreateWallet(String userId) {
        return walletRepository.findByUserId(userId).orElseGet(() -> {
            String walletId = UUID.randomUUID().toString();
            Wallet newWallet = new Wallet(walletId, userId, BigDecimal.ZERO, BigDecimal.ZERO);
            return walletRepository.save(newWallet);
        });
    }

    @Override
    @Transactional(readOnly = true)
    public WalletResponseDTO getWalletDTO(String userId) {
        return walletRepository.findByUserId(userId)
                .map(WalletResponseDTO::fromEntity)
                .orElseGet(() -> WalletResponseDTO.empty(userId));
    }

    @Override
    @Transactional
    public Wallet topup(String userId, BigDecimal amount, String referenceId) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Số tiền nạp phải lớn hơn 0.");
        }

        // BR-WAL-01: Chặn hoàn toàn nạp tiền tự do trên môi trường thực tế (Real Mode)
        // Tuyệt đối không chấp nhận các tiền tố chuỗi (prefix) do client tự sinh làm bằng chứng thanh toán
        if (!allowDirectTopup || !runtime.matchesProfiles("test")) {
            log.warn("Blocked arbitrary wallet topup attempt for user {} amount {} referenceId {}", userId, amount, referenceId);
            throw new BusinessException(ErrorCode.DIRECT_TOPUP_BLOCKED,
                    "Nạp tiền trực tiếp bị vô hiệu hóa trên môi trường thực tế khi chưa kết nối cổng thanh toán trực tuyến hoặc đối soát kế toán.");
        }

        // Idempotency: Chống nạp trùng cùng một mã giao dịch
        if (referenceId != null && !referenceId.isBlank()) {
            boolean alreadyProcessed = transactionRepository.existsByReferenceId(referenceId);
            if (alreadyProcessed) {
                log.warn("Duplicate topup referenceId [{}] for user [{}]. Blocked duplicate credit.", referenceId, userId);
                throw new BusinessException(ErrorCode.CONFLICT, "Giao dịch nạp tiền với mã tham chiếu này đã được xử lý trước đó.");
            }
        }

        Wallet wallet = walletRepository.findByUserIdForUpdate(userId).orElseGet(() -> getOrCreateWallet(userId));
        post(wallet, movement(wallet, amount, WalletTransactionType.TOPUP, "TOPUP_GATEWAY",
                referenceId != null ? referenceId : UUID.randomUUID().toString()));
        log.info("Wallet topup {} VND for user {}", amount, userId);
        return wallet;
    }

    @Override
    @Transactional
    public void lockDeposit(String userId, String auctionId, BigDecimal amount) {
        requireDepositAmount(amount);
        Wallet wallet = walletRepository.findByUserIdForUpdate(userId).orElseThrow(() ->
                new BusinessException(ErrorCode.INSUFFICIENT_DEPOSIT_BALANCE, "Ví không đủ số dư khả dụng để đặt cọc."));

        BigDecimal outstanding = transactionRepository.sumLockedForAuction(wallet.getId(), auctionId);
        if (outstanding != null && outstanding.signum() != 0) {
            if (outstanding.compareTo(amount) == 0) return;
            throw new BusinessException(ErrorCode.CONFLICT, "Sổ cọc của phiên không khớp số tiền cần khóa.");
        }

        if (wallet.getAvailableBalance().compareTo(amount) < 0) {
            throw new BusinessException(
                    ErrorCode.INSUFFICIENT_DEPOSIT_BALANCE,
                    "Số dư khả dụng trong ví (" + wallet.getAvailableBalance() + " VNĐ) không đủ để đặt cọc đấu giá (" + amount + " VNĐ)."
            );
        }

        post(wallet, movement(wallet, amount.negate(), WalletTransactionType.DEPOSIT_LOCK, "AUCTION", auctionId));
        log.info("Locked deposit {} VND from user {} for auction {}", amount, userId, auctionId);
    }

    @Override
    @Transactional
    public void releaseDeposit(String userId, String auctionId, BigDecimal amount) {
        requireDepositAmount(amount);
        Wallet wallet = lockedWallet(userId);
        if (closeDeposit(wallet, movement(wallet, amount, WalletTransactionType.DEPOSIT_RELEASE, "AUCTION", auctionId))) {
            log.info("Released deposit {} VND to user {} for auction {}", amount, userId, auctionId);
        }
    }

    @Override
    @Transactional
    public void applyDeposit(String userId, String auctionId, BigDecimal amount) {
        requireDepositAmount(amount);
        Wallet wallet = lockedWallet(userId);
        if (closeDeposit(wallet, movement(wallet, amount, WalletTransactionType.DEPOSIT_APPLIED, "AUCTION", auctionId))) {
            log.info("Applied deposit {} VND for winner {} in auction {}", amount, userId, auctionId);
        }
    }

    @Override
    @Transactional
    public void forfeitDeposit(String winnerId, String sellerId, String auctionId, BigDecimal amount) {
        requireDepositAmount(amount);
        Wallet winnerWallet = lockedWallet(winnerId);
        if (!closeDeposit(winnerWallet, movement(winnerWallet, amount.negate(), WalletTransactionType.DEPOSIT_FORFEIT_PLATFORM,
                "AUCTION_DEFAULT_FORFEIT", auctionId))) return;

        // BR-REP-01: 70% credited to the seller and 30% recorded as the platform share.
        BigDecimal sellerShare = amount.multiply(new BigDecimal("0.70")).setScale(0, RoundingMode.HALF_UP);
        Wallet sellerWallet = walletRepository.findByUserIdForUpdate(sellerId).orElseGet(() -> getOrCreateWallet(sellerId));
        post(sellerWallet, movement(sellerWallet, sellerShare, WalletTransactionType.DEPOSIT_FORFEIT_SELLER,
                "AUCTION_FORFEIT_COMPENSATION", auctionId));
        log.info("Forfeited deposit {} VND of winner {}: {} VND to seller {}, {} VND to platform for auction {}",
                amount, winnerId, sellerShare, sellerId, amount.subtract(sellerShare), auctionId);
    }

    private Wallet lockedWallet(String userId) {
        return walletRepository.findByUserIdForUpdate(userId).orElseThrow(() ->
                new BusinessException(ErrorCode.CONFLICT, "Không tìm thấy ví chứa tiền cọc."));
    }

    private void requireDepositAmount(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 2) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Số tiền cọc phải lớn hơn 0 và có tối đa hai chữ số thập phân.");
        }
    }

    private boolean closeDeposit(Wallet wallet, WalletTransaction transaction) {
        BigDecimal amount = transaction.getLockedDelta().negate();
        String auctionId = transaction.getReferenceId();
        BigDecimal outstanding = transactionRepository.sumLockedForAuction(wallet.getId(), auctionId);
        if (outstanding != null && outstanding.signum() == 0
                && transactionRepository.existsByWalletIdAndReferenceIdAndTypeAndAmount(
                        wallet.getId(), auctionId, transaction.getType(), transaction.getAmount())) {
            return false;
        }
        if (outstanding == null || outstanding.compareTo(amount) != 0 || wallet.getLockedBalance().compareTo(amount) < 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "Số tiền đã khóa cho phiên không khớp sổ giao dịch cọc.");
        }
        post(wallet, transaction);
        return true;
    }

    private WalletTransaction movement(Wallet wallet, BigDecimal amount, WalletTransactionType type,
                                       String referenceType, String referenceId) {
        return new WalletTransaction(UUID.randomUUID().toString(), wallet.getId(), amount, type, referenceType, referenceId);
    }

    private void post(Wallet wallet, WalletTransaction transaction) {
        wallet.setAvailableBalance(wallet.getAvailableBalance().add(transaction.getAvailableDelta()));
        wallet.setLockedBalance(wallet.getLockedBalance().add(transaction.getLockedDelta()));
        walletRepository.save(wallet);
        transactionRepository.save(transaction);
    }

    @Override
    @Transactional
    public void deductBuyerReputation(String userId, int points, String reason, String referenceId) {
        // Idempotency: Không trừ điểm 2 lần cho cùng một sự kiện và auction reference
        boolean alreadyDeducted = reputationLogRepository.existsByUserIdAndReasonAndReferenceId(userId, reason, referenceId);
        if (alreadyDeducted) {
            log.warn("Reputation deduction already recorded for user {} with reason {} and ref {}. Skipped.",
                    userId, reason, referenceId);
            return;
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));

        int newScore = Math.max(0, user.getBuyerScore() - points);
        user.setBuyerScore(newScore);
        userRepository.save(user);

        String logId = UUID.randomUUID().toString();
        ReputationLog logEntry = new ReputationLog(logId, userId, -points, reason, referenceId);
        reputationLogRepository.save(logEntry);

        log.info("Deducted {} reputation points from user {} (new score: {}). Reason: {}",
                points, userId, newScore, reason);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<WalletTransaction> getTransactions(String userId, Pageable pageable) {
        return walletRepository.findByUserId(userId)
                .map(wallet -> transactionRepository.findByWalletIdOrderByCreatedAtDescIdDesc(wallet.getId(), pageable))
                .orElseGet(() -> Page.empty(pageable));
    }
}
