# AUCTION CONCURRENCY & TRANSACTION ISOLATION DESIGN

**Dự án:** `Nexus-Personal-Lab`  
**Phiên bản:** Akatsuki v0.6  
**Module:** Real Auction Engine Concurrency Controls

---

## 1. THÁCH THỨC VÀ BÀI TOÁN TRANH CHẤP (RACE CONDITIONS)

Hệ thống đấu giá trực tuyến theo thời gian thực luôn đối mặt với những kịch bản xung đột cực kỳ khốc liệt:
1. **Double-bidding & Race Outbidding:** Hai người dùng cùng gửi lệnh đặt giá tại cùng một mili-giây, dẫn đến nguy cơ ghi nhận hai bước giá cùng một mức hoặc vi phạm bước giá tối thiểu.
2. **Buy-Now vs Final Bid Collision:** Một người dùng bấm Mua ngay cùng lúc một người khác gửi bước giá cuối cùng.
3. **Double-Spend trên Số dư Ví:** Người dùng đồng thời đặt cọc hai phiên đấu giá khác nhau khi số dư ví chỉ đủ cho một phiên.
4. **Sniping Window Race Condition:** Nhiều lệnh đặt giá tràn vào trong những giây cuối cùng, có thể gây tính sai số lần gia hạn hoặc mốc thời gian kết thúc `endsAt`.

---

## 2. GIẢI PHÁP KIẾN TRÚC: PESSIMISTIC WRITE LOCKING

Thay vì sử dụng Optimistic Locking (`@Version`) dễ gây ra tỷ lệ `OptimisticLockingFailureException` cao và buộc người dùng phải thử lại liên tục, hệ thống lựa chọn **Pessimistic Write Locking (`SELECT FOR UPDATE`)** tại các điểm nóng giao dịch quan trọng.

### 2.1. Khóa bản ghi Auction khi Đặt giá & Mua ngay
Trong `AuctionRepository.java`:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT a FROM Auction a WHERE a.id = :id")
Optional<Auction> findByIdForUpdate(@Param("id") UUID id);
```
- Khi một yêu cầu đặt giá (`buyerPlaceBid`) hoặc mua ngay (`buyerBuyNow`) được tiếp nhận trong giao dịch `@Transactional`, database engine sẽ khóa độc quyền dòng dữ liệu của phiên đấu giá tương ứng.
- Bất kỳ giao dịch đặt giá cạnh tranh nào khác sẽ phải xếp hàng chờ cho đến khi giao dịch hiện tại hoàn tất (`COMMIT`).
- Dữ liệu `currentHighestBid`, `nextMinBid`, `endsAt`, và `extensionCount` được đọc và cập nhật hoàn toàn nhất quán.

### 2.2. Khóa bản ghi Ví khi Đặt cọc & Khấu trừ
Trong `WalletRepository.java`:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT w FROM Wallet w WHERE w.userId = :userId")
Optional<Wallet> findByUserIdForUpdate(@Param("userId") UUID userId);
```
- Ngăn ngừa tuyệt đối tình trạng double-spend khi người dùng mở nhiều tab trình duyệt để đặt cọc.
- Số dư `availableBalance` và `lockedBalance` được kiểm tra và chuyển dịch nguyên tử (atomic balance mutation).

---

## 3. CƠ CHẾ IDEMPOTENCY KEY (CHỐNG LỆNH LẶP)

Đối với các endpoint đặt giá (`POST /api/v1/buyer/auctions/{id}/bids`):
- Cho phép truyền header hoặc trường `idempotencyKey` trong payload.
- Trước khi xử lý, hệ thống kiểm tra sự tồn tại của `idempotencyKey` trong bảng `bids`.
- Nếu đã tồn tại bước giá với `idempotencyKey` đó, hệ thống trả về ngay lập tức kết quả của lần đặt giá trước mà không thực hiện trừ tiền hay gia hạn thêm lần nữa.

---

## 4. BẢO VỆ CHỐNG BẮN TỈA NGUYÊN TỬ (ATOMIC ANTI-SNIPING)

Trong phương thức `AuctionServiceImpl.placeBid`:
```java
Instant now = Instant.now();
long secondsRemaining = ChronoUnit.SECONDS.between(now, auction.getEndsAt());

if (secondsRemaining <= 600) { // Trong vòng 10 phút cuối
    Instant newEndsAt = auction.getEndsAt().plusSeconds(180); // Gia hạn đúng 3 phút
    auction.setEndsAt(newEndsAt);
    auction.setExtensionCount(auction.getExtensionCount() + 1);

    AuctionExtension extension = new AuctionExtension(
        auction.getId(),
        180,
        bid.getId(),
        newEndsAt,
        "Anti-sniping: Gia hạn 3 phút do có lượt đặt giá trong 10 phút cuối"
    );
    auctionExtensionRepository.save(extension);
}
```
Nhờ có khóa bi quan `findByIdForUpdate`, chuỗi thao tác:
1. Tính thời gian còn lại.
2. Cộng dồn 180 giây vào `endsAt`.
3. Tăng bộ đếm `extensionCount`.
4. Ghi nhận nhật ký gia hạn `AuctionExtension`.
được thực thi trọn vẹn trong một đơn vị giao dịch duy nhất, loại bỏ hoàn toàn khả năng bị tính sai do ghi đè song song.
