/**
 * SMS provider abstraction. Credentials come from environment variables.
 * Without a provider, development writes messages to the server log. Production
 * fails closed so one-time passwords are never exposed in application logs.
 */

export type NotificationResult = { ok: boolean; provider: string; messageId?: string; error?: string };

export type SmsProvider = {
  name: string;
  send(to: string, text: string): Promise<NotificationResult>;
};

const consoleProvider: SmsProvider = {
  name: "console",
  async send(to, text) {
    console.info(`[sms:console] to=${to} text=${text}`);
    return { ok: true, provider: "console", messageId: `log-${Date.now()}` };
  }
};

function kavenegarProvider(apiKey: string): SmsProvider {
  return {
    name: "kavenegar",
    async send(to, text) {
      try {
        const url = `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/sms/send.json`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ receptor: to, message: text }),
          signal: AbortSignal.timeout(10000)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) return { ok: false, provider: "kavenegar", error: `HTTP ${response.status}` };
        const entry = data?.entries?.[0];
        return { ok: true, provider: "kavenegar", messageId: String(entry?.messageid ?? "") };
      } catch (error) {
        return { ok: false, provider: "kavenegar", error: error instanceof Error ? error.message : "send failed" };
      }
    }
  };
}

export function smsProvider(): SmsProvider {
  const key = process.env.TIYMA_SMS_API_KEY || "";
  const name = (process.env.TIYMA_SMS_PROVIDER || "").toLowerCase();
  if (name === "kavenegar" && key) return kavenegarProvider(key);
  if (process.env.NODE_ENV === "production") {
    return {
      name: "none",
      async send() {
        return { ok: false, provider: "none", error: "SMS provider is not configured" };
      }
    };
  }
  return consoleProvider;
}

export function smsConfigured() {
  return Boolean(process.env.TIYMA_SMS_API_KEY) && (process.env.TIYMA_SMS_PROVIDER || "").toLowerCase() === "kavenegar";
}

export async function sendSms(to: string, text: string): Promise<NotificationResult> {
  if (!/^\+?\d{10,15}$/.test(to)) return { ok: false, provider: "none", error: "invalid phone" };
  return smsProvider().send(to, text);
}

type BookingMessage = {
  event: "CREATED" | "CONFIRMED" | "CANCELED" | "DONE" | "REMINDER";
  customerName: string;
  date: string;
  time: string;
  serviceName: string;
  barberName: string;
  code: string;
};

export function bookingMessage(payload: BookingMessage): string {
  const head = payload.event === "CREATED" ? "نوبت شما ثبت شد"
    : payload.event === "CONFIRMED" ? "نوبت شما تایید شد"
    : payload.event === "CANCELED" ? "نوبت شما لغو شد"
    : payload.event === "DONE" ? "از مراجعه شما ممنونیم"
    : "یادآوری نوبت";
  return `${head}\n${payload.serviceName} با ${payload.barberName}\n${payload.date} ساعت ${payload.time}\nکد پیگیری: ${payload.code}`;
}
