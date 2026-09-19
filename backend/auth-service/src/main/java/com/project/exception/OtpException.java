package com.project.exception;

import org.springframework.http.HttpStatus;

public class OtpException extends RuntimeException {

    private final HttpStatus status;
    private final Integer remainingAttempts;

    public OtpException(String message) {
        super(message);
        this.status = HttpStatus.BAD_REQUEST;
        this.remainingAttempts = null;
    }

    public OtpException(String message, HttpStatus status) {
        super(message);
        this.status = status;
        this.remainingAttempts = null;
    }

    public OtpException(String message, HttpStatus status, Integer remainingAttempts) {
        super(message);
        this.status = status;
        this.remainingAttempts = remainingAttempts;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public Integer getRemainingAttempts() {
        return remainingAttempts;
    }
}
