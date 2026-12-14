export interface VerificationEmail {
  email: string;
  verificationUrl: string;
}

export interface PasswordResetEmail {
  email: string;
  resetUrl: string;
}

export interface PasswordChangedEmail {
  email: string;
}

export interface EmailVerificationDelivery {
  isConfigured(): boolean;
  sendVerificationEmail(message: VerificationEmail): Promise<void>;
  sendPasswordResetEmail(message: PasswordResetEmail): Promise<void>;
  sendPasswordChangedEmail(message: PasswordChangedEmail): Promise<void>;
}

/** Production remains closed until an approved email provider is wired in. */
export class UnconfiguredEmailDelivery implements EmailVerificationDelivery {
  isConfigured(): boolean { return false; }
  async sendVerificationEmail(): Promise<void> {
    throw new Error("Email delivery is not configured.");
  }
  async sendPasswordResetEmail(): Promise<void> { throw new Error("Email delivery is not configured."); }
  async sendPasswordChangedEmail(): Promise<void> { throw new Error("Email delivery is not configured."); }
}

/** Only available to integration tests; captured tokens never enter application logs or HTTP responses. */
export class TestEmailDelivery implements EmailVerificationDelivery {
  readonly messages: VerificationEmail[] = [];
  readonly passwordResetMessages: PasswordResetEmail[] = [];
  readonly passwordChangedMessages: PasswordChangedEmail[] = [];
  isConfigured(): boolean { return process.env.NODE_ENV === "test"; }
  async sendVerificationEmail(message: VerificationEmail): Promise<void> {
    if (!this.isConfigured()) throw new Error("Test email delivery is available only in tests.");
    this.messages.push(message);
  }
  async sendPasswordResetEmail(message: PasswordResetEmail): Promise<void> {
    if (!this.isConfigured()) throw new Error("Test email delivery is available only in tests.");
    this.passwordResetMessages.push(message);
  }
  async sendPasswordChangedEmail(message: PasswordChangedEmail): Promise<void> {
    if (!this.isConfigured()) throw new Error("Test email delivery is available only in tests.");
    this.passwordChangedMessages.push(message);
  }
}
