const SENSITIVE_KEY =
  /password|secret|authorization|cookie|token|otp|signature|credential|rawpayload/i;

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactValue);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? "[REDACTED]" : redactValue(item),
      ])
    );
  }
  return value;
}

export function redactSensitiveFields(value: unknown): unknown {
  return redactValue(value);
}

export function logSecurityEvent(
  event: string,
  fields: Record<string, unknown> = {}
): void {
  const safeFields = redactSensitiveFields(fields) as Record<string, unknown>;
  console.info(
    JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      ...safeFields,
    })
  );
}
