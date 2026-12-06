package com.nexus.modules.auth.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auth.dto.AuthResponse;
import com.nexus.modules.auth.dto.LoginRequest;
import com.nexus.modules.auth.dto.RegisterRequest;
import com.nexus.modules.auth.dto.ResendOtpRequest;
import com.nexus.modules.auth.dto.VerifyOtpRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public interface AuthService {

    ApiResponse<String> register(RegisterRequest req, HttpServletRequest request);

    ApiResponse<String> verifyOtp(VerifyOtpRequest req, HttpServletRequest request);

    ApiResponse<String> resendOtp(ResendOtpRequest req, HttpServletRequest request);

    ApiResponse<AuthResponse> login(LoginRequest req, HttpServletRequest request, HttpServletResponse response);

    ApiResponse<AuthResponse> refresh(HttpServletRequest request, HttpServletResponse response);

    ApiResponse<AuthResponse> restoreSession(HttpServletRequest request, HttpServletResponse response);

    ApiResponse<String> logout(HttpServletRequest request, HttpServletResponse response);
}
