package com.project.repository;

import com.project.auth.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {

    Optional<OtpVerification> findByVerificationId(String verificationId);

    Optional<OtpVerification> findTopByEmailOrderByCreatedAtDesc(String email);

    Optional<OtpVerification> findTopByPhoneOrderByCreatedAtDesc(String phone);

    List<OtpVerification> findByEmailAndCreatedAtAfter(String email, Instant after);

    List<OtpVerification> findByPhoneAndCreatedAtAfter(String phone, Instant after);
}
