package com.project.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
@Slf4j
public class SmsService {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${app.sms.provider:development}")
    private String smsProvider;

    @Value("${app.sms.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${app.sms.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${app.sms.twilio.from-number:}")
    private String twilioFromNumber;

    @Value("${app.sms.fast2sms.api-key:}")
    private String fast2smsApiKey;

    @Value("${app.sms.api-url:}")
    private String genericApiUrl;

    @Value("${app.sms.api-key:}")
    private String genericApiKey;

    @Value("${app.sms.sender-id:AGRISA}")
    private String smsSenderId;

    /**
     * Send OTP SMS to specific user mobile number
     * @param rawPhone Recipient phone number
     * @param otp Plaintext 6-digit OTP
     * @return true if successfully delivered, false otherwise
     */
    public boolean sendOtpSms(String rawPhone, String otp) {
        if (rawPhone == null || rawPhone.isBlank() || otp == null || otp.isBlank()) {
            log.warn("[SmsService] Missing recipient phone or OTP");
            return false;
        }

        String phone = normalizePhone(rawPhone);
        String message = String.format(
            "Your AgriSaarthi verification OTP is %s. It expires in 5 minutes. Do not share this OTP with anyone.",
            otp
        );

        // Check if provider configured
        String provider = (smsProvider != null) ? smsProvider.trim().toLowerCase() : "development";

        if ("twilio".equals(provider) && isConfigured(twilioAccountSid) && isConfigured(twilioAuthToken)) {
            return sendTwilioSms(phone, message);
        } else if ("fast2sms".equals(provider) && isConfigured(fast2smsApiKey)) {
            return sendFast2Sms(phone, otp);
        } else if (isConfigured(genericApiUrl) && isConfigured(genericApiKey)) {
            return sendGenericSms(phone, message);
        }

        // Development Simulation Fallback
        log.info("=================================================================");
        log.info("📱 [SmsService:DevSimulation] Real SMS keys not detected.");
        log.info("   Destination Phone : {}", phone);
        log.info("   Generated OTP     : {}", otp);
        log.info("   Message Payload   : \"{}\"", message);
        log.info("   (To enable real SMS delivery, configure TWILIO_* or FAST2SMS_API_KEY)");
        log.info("=================================================================");
        return true;
    }

    private boolean sendTwilioSms(String phone, String message) {
        try {
            String url = String.format("https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json", twilioAccountSid);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            String auth = twilioAccountSid + ":" + twilioAuthToken;
            headers.set("Authorization", "Basic " + Base64.getEncoder().encodeToString(auth.getBytes()));

            MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
            map.add("To", phone);
            map.add("From", twilioFromNumber);
            map.add("Body", message);

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(map, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("[SmsService:Twilio] Successfully sent SMS to {}", maskPhone(phone));
                return true;
            }
        } catch (Exception e) {
            log.error("[SmsService:Twilio] Error sending SMS to {}: {}", maskPhone(phone), e.getMessage());
        }
        return false;
    }

    private boolean sendFast2Sms(String phone, String otp) {
        try {
            String digits = phone.replaceAll("[^0-9]", "");
            String tenDigit = digits.length() >= 10 ? digits.substring(digits.length() - 10) : digits;

            String url = "https://www.fast2sms.com/dev/bulkV2";
            HttpHeaders headers = new HttpHeaders();
            headers.set("authorization", fast2smsApiKey);
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = new HashMap<>();
            body.put("variables_values", otp);
            body.put("route", "otp");
            body.put("numbers", tenDigit);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("[SmsService:Fast2SMS] Successfully sent OTP to {}", maskPhone(phone));
                return true;
            }
        } catch (Exception e) {
            log.error("[SmsService:Fast2SMS] Error sending SMS to {}: {}", maskPhone(phone), e.getMessage());
        }
        return false;
    }

    private boolean sendGenericSms(String phone, String message) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + genericApiKey);

            Map<String, Object> body = new HashMap<>();
            body.put("to", phone);
            body.put("sender", smsSenderId);
            body.put("message", message);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(genericApiUrl, request, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            log.error("[SmsService:Generic] Error sending SMS to {}: {}", maskPhone(phone), e.getMessage());
            return false;
        }
    }

    public String normalizePhone(String rawPhone) {
        if (rawPhone == null) return "";
        String clean = rawPhone.trim().replaceAll("[\\s\\-()]", "");
        if (clean.startsWith("+")) {
            return clean;
        }
        String digits = clean.replaceAll("[^0-9]", "");
        if (digits.length() == 10) {
            return "+91" + digits; // Default Indian format
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            return "+91" + digits.substring(1);
        } else if (digits.length() == 12 && digits.startsWith("91")) {
            return "+" + digits;
        }
        return "+" + digits;
    }

    public String maskPhone(String phone) {
        if (phone == null || phone.length() < 7) return phone;
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.length() >= 10) {
            String lastFour = digits.substring(digits.length() - 4);
            return "+91 ******" + lastFour;
        }
        return phone.substring(0, 3) + "***" + phone.substring(phone.length() - 2);
    }

    private boolean isConfigured(String val) {
        return val != null && !val.isBlank() && !val.startsWith("YOUR_");
    }
}
