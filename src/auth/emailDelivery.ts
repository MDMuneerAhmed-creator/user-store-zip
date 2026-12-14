export interface VerificationEmail {
  email: string;
  verificationUrl: string;
}

export interface EmailVerificationDelivery {
  isConfigured(): boolean;
  sendVerificationEmail(message: VerificationEmail): Promise<void>;
}

/** Production remains closed until an approved email provider is wired in. */
export class UnconfiguredEmailDelivery implements EmailVerificationDelivery {
  isConfigured(): boolean { return false; }
  async sendVerificationEmail(): Promise<void> {
    throw new Error("Email delivery is not configured.");
  }
}

/** Only available to integration tests; captured tokens never enter application logs or HTTP responses. */
export class TestEmailDelivery implements EmailVerificationDelivery {
  readonly messages: VerificationEmail[] = [];
  isConfigured(): boolean { return process.env.NODE_ENV === "test"; }
  async sendVerificationEmail(message: VerificationEmail): Promise<void> {
    if (!this.isConfigured()) throw new Error("Test email delivery is available only in tests.");
    this.messages.push(message);
  }
}
