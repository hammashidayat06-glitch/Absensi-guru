export interface WhatsAppSendPayload {
  to: string;
  message: string;
}

export interface WhatsAppSendResult {
  ok: boolean;
  provider: string;
  errorMessage?: string;
}

export interface WhatsAppProvider {
  readonly name: string;
  sendMessage(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult>;
}

class MockWhatsAppProvider implements WhatsAppProvider {
  readonly name = "mock";

  async sendMessage(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
    if (!payload.to || payload.to.length < 8) {
      return {
        ok: false,
        provider: this.name,
        errorMessage: "Nomor WhatsApp tidak valid.",
      };
    }

    // Simulated failure hook for testing retry flow (e.g., phone ending with 0000)
    if (payload.to.endsWith("0000")) {
      return {
        ok: false,
        provider: this.name,
        errorMessage: "Simulasi gagal kirim (nomor uji 0000).",
      };
    }

    console.info(`[WA:MOCK] To=${payload.to} | Message="${payload.message}"`);
    return {
      ok: true,
      provider: this.name,
    };
  }
}

class WebhookWhatsAppProvider implements WhatsAppProvider {
  readonly name = "webhook";
  private readonly url: string;
  private readonly token: string;

  constructor(url: string, token: string) {
    this.url = url;
    this.token = token;
  }

  async sendMessage(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
    if (!this.url) {
      return {
        ok: false,
        provider: this.name,
        errorMessage: "WA_API_URL belum dikonfigurasi.",
      };
    }

    try {
      const response = await fetch(this.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(this.token ? { Authorization: this.token } : {}),
        },
        body: JSON.stringify({
          target: payload.to,
          to: payload.to,
          message: payload.message,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        return {
          ok: false,
          provider: this.name,
          errorMessage: `HTTP ${response.status}: ${text.slice(0, 200) || "Gagal mengirim pesan."}`,
        };
      }

      return { ok: true, provider: this.name };
    } catch (error) {
      return {
        ok: false,
        provider: this.name,
        errorMessage:
          error instanceof Error ? error.message : "Gagal menghubungi gateway WA.",
      };
    }
  }
}

export function getWhatsAppProvider(): WhatsAppProvider {
  const mode = (process.env.WA_PROVIDER ?? "mock").trim().toLowerCase();
  if (mode === "webhook") {
    return new WebhookWhatsAppProvider(
      process.env.WA_API_URL ?? "",
      process.env.WA_API_TOKEN ?? ""
    );
  }
  return new MockWhatsAppProvider();
}
