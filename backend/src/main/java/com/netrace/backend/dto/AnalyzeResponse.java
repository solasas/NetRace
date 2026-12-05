package com.netrace.backend.dto;

/**
 * ttfbMs, downloadMs, and totalTimeMs describe the one real HTTP
 * request whose statusCode/protocol/content* this response reports;
 * totalTimeMs == ttfbMs + downloadMs always holds - that is the only
 * arithmetic identity this model guarantees. probes holds separate,
 * independent DNS/TCP/TLS measurements that are not part of that
 * request's timeline and must not be summed with it or with each
 * other. See docs/measurement.md for the full methodology and why.
 * <p>
 * responseSizeBytes is the number of body bytes actually read (capped
 * by the configured max response size); redirectCount is how many
 * redirects were followed to reach url.
 */
public record AnalyzeResponse(

        String url,
        int statusCode,
        String protocol,
        Long contentLength,
        String contentType,
        long ttfbMs,
        long downloadMs,
        boolean bodyTruncated,
        long totalTimeMs,
        Probes probes,
        long responseSizeBytes,
        int redirectCount

) {

    public AnalyzeResponse(String url, int statusCode, String protocol, Long contentLength, String contentType,
            long ttfbMs, long downloadMs, boolean bodyTruncated, long totalTimeMs, Probes probes) {
        this(url, statusCode, protocol, contentLength, contentType, ttfbMs, downloadMs, bodyTruncated,
                totalTimeMs, probes, 0L, 0);
    }
}
