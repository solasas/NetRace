package com.netrace.backend.dto;

/**
 * One URL's outcome within a comparison. success distinguishes a real
 * result from a failure at a glance; statusCode/protocol/totalTimeMs
 * are null on failure, and error is null on success - never a mix of
 * both, so a caller never has to guess which fields are meaningful.
 * dns, tcp, and tls are populated whenever those phases are analyzed,
 * including when they fail - they indicate which phase(s) succeeded
 * vs failed. tls is null for HTTP URLs. totalTimeMs is the same real,
 * observed measurement HttpAnalyzer reports for a single analysis
 * (see docs/measurement.md) - not a synthetic or averaged figure, and
 * not a claim that one URL is objectively faster than another based on
 * this one observation.
 * <p>
 * ttfbMs/downloadMs split totalTimeMs exactly as in AnalyzeResponse
 * (null on failure). errorCode is the same machine-readable code
 * /api/analyze would return for this failure (e.g. DNS_FAILURE,
 * INVALID_URL), null on success.
 */
public record CompareResult(
        String url,
        boolean success,
        Integer statusCode,
        String protocol,
        Long totalTimeMs,
        Long ttfbMs,
        Long downloadMs,
        String error,
        String errorCode,
        DnsResult dns,
        TcpResult tcp,
        TlsResult tls
) {

    public static CompareResult success(String url, HttpResult result, DnsResult dns, TcpResult tcp, TlsResult tls) {
        return new CompareResult(url, true, result.statusCode(), result.protocol(), result.totalTimeMs(),
                result.ttfbMs(), result.downloadMs(), null, null, dns, tcp, tls);
    }

    public static CompareResult failure(String url, String error) {
        return failure(url, null, error);
    }

    public static CompareResult failure(String url, String errorCode, String error) {
        return new CompareResult(url, false, null, null, null, null, null, error, errorCode, null, null, null);
    }

    public static CompareResult failureWithPartialResults(
            String url, String errorCode, String error, DnsResult dns, TcpResult tcp, TlsResult tls) {
        return new CompareResult(url, false, null, null, null, null, null, error, errorCode, dns, tcp, tls);
    }
}
