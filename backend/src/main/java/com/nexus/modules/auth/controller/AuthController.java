package com.nexus.modules.auth.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auth.dto.*;
import com.nexus.modules.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication & Sessions", description = "Quản lý đăng ký, OTP, đăng nhập JWT, xoay vòng Refresh Token và đăng xuất")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Đăng ký tài khoản chung", description = "Đăng ký tài khoản BUYER hoặc SELLER và sinh mã xác thực OTP")
    public ResponseEntity<ApiResponse<String>> register(@Valid @RequestBody RegisterRequest req, HttpServletRequest request) {
        return ResponseEntity.ok(authService.register(req, request));
    }

    @PostMapping("/register/buyer")
    @Operation(summary = "Đăng ký Người mua (Buyer)", description = "Đăng ký tài khoản Buyer độc quyền và kích hoạt quy chế người mua")
    public ResponseEntity<ApiResponse<String>> registerBuyer(@Valid @RequestBody RegisterRequest req, HttpServletRequest request) {
        req.setAccountType("BUYER");
        return ResponseEntity.ok(authService.register(req, request));
    }

    @PostMapping("/register/seller")
    @Operation(summary = "Đăng ký Người bán (Seller)", description = "Đăng ký tài khoản Seller độc quyền và kích hoạt quy chế người bán")
    public ResponseEntity<ApiResponse<String>> registerSeller(@Valid @RequestBody RegisterRequest req, HttpServletRequest request) {
        req.setAccountType("SELLER");
        return ResponseEntity.ok(authService.register(req, request));
    }

    @PostMapping("/verify-otp")
    @Operation(summary = "Xác minh OTP kích hoạt", description = "Xác thực mã OTP 6 số để kích hoạt tài khoản")
    public ResponseEntity<ApiResponse<String>> verifyOtp(@Valid @RequestBody VerifyOtpRequest req, HttpServletRequest request) {
        return ResponseEntity.ok(authService.verifyOtp(req, request));
    }

    @PostMapping("/resend-otp")
    @Operation(summary = "Gửi lại mã OTP", description = "Tạo và gửi lại mã OTP mới kèm cơ chế chống spam (cooldown 60s)")
    public ResponseEntity<ApiResponse<String>> resendOtp(@Valid @RequestBody ResendOtpRequest req, HttpServletRequest request) {
        return ResponseEntity.ok(authService.resendOtp(req, request));
    }

    @PostMapping("/login")
    @Operation(summary = "Đăng nhập", description = "Đăng nhập email/mật khẩu, trả về Access Token 15m và HttpOnly Refresh Token Cookie 7d")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.login(req, request, response));
    }

    @PostMapping("/login/buyer")
    @Operation(summary = "Đăng nhập Cổng Người mua", description = "Xác thực danh tính và kiểm tra tư cách Người mua")
    public ResponseEntity<ApiResponse<AuthResponse>> loginBuyer(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        req.setPortal("BUYER");
        return ResponseEntity.ok(authService.login(req, request, response));
    }

    @PostMapping("/login/seller")
    @Operation(summary = "Đăng nhập Cổng Người bán", description = "Xác thực danh tính và kiểm tra tư cách Người bán")
    public ResponseEntity<ApiResponse<AuthResponse>> loginSeller(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        req.setPortal("SELLER");
        return ResponseEntity.ok(authService.login(req, request, response));
    }

    @PostMapping("/login/internal")
    @Operation(summary = "Đăng nhập Cổng Điều hành Nội bộ", description = "Xác thực danh tính nhân sự Staff và Admin")
    public ResponseEntity<ApiResponse<AuthResponse>> loginInternal(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        req.setPortal("INTERNAL");
        return ResponseEntity.ok(authService.login(req, request, response));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Làm mới Access Token", description = "Xoay vòng Refresh Token (Token Rotation) và cấp Access Token mới")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(HttpServletRequest request, HttpServletResponse response) {
        return ResponseEntity.ok(authService.refresh(request, response));
    }

    @PostMapping("/session")
    @Operation(summary = "Khôi phục phiên trình duyệt", description = "Khôi phục phiên từ cookie hiện có hoặc xác nhận chưa đăng nhập")
    public ResponseEntity<ApiResponse<AuthResponse>> restoreSession(HttpServletRequest request, HttpServletResponse response) {
        return ResponseEntity.ok(authService.restoreSession(request, response));
    }

    @PostMapping("/logout")
    @Operation(summary = "Đăng xuất", description = "Thu hồi Refresh Token session và xóa cookie")
    public ResponseEntity<ApiResponse<String>> logout(HttpServletRequest request, HttpServletResponse response) {
        return ResponseEntity.ok(authService.logout(request, response));
    }
}
