import * as oidc from "openid-client";

export const GOOGLE_PROVIDER = "google";
export const GOOGLE_ISSUER = "https://accounts.google.com";
export const GOOGLE_CALLBACK_PATH = "/auth/google/callback";

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleVerifiedClaims {
  subject: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export interface GoogleOidcAdapter {
  createAuthorizationUrl(input: { redirectUri: string; state: string; nonce: string; codeChallenge: string }): Promise<string>;
  verifyCallback(input: { callbackUrl: URL; redirectUri: string; state: string; nonce: string; codeVerifier: string }): Promise<GoogleVerifiedClaims>;
}

export function readGoogleOAuthConfig(env: NodeJS.ProcessEnv = process.env): GoogleOAuthConfig | undefined {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  const redirectUri = env.GOOGLE_REDIRECT_URI?.trim() ?? "";
  if (!clientId || !clientSecret || !redirectUri) return undefined;
  try {
    const redirect = new URL(redirectUri);
    const production = env.NODE_ENV === "production";
    const localHttp = redirect.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(redirect.hostname);
    if ((redirect.protocol !== "https:" && !localHttp) || redirect.username || redirect.password || redirect.hash ||
      redirect.pathname !== GOOGLE_CALLBACK_PATH || redirect.search) return undefined;
    if (production && redirect.protocol !== "https:") return undefined;
  } catch { return undefined; }
  return { clientId, clientSecret, redirectUri };
}

export function isGoogleOAuthConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return readGoogleOAuthConfig(env) !== undefined;
}

export class GoogleOidcClient implements GoogleOidcAdapter {
  private configuration?: Promise<oidc.Configuration>;

  constructor(private readonly settings: GoogleOAuthConfig) {}

  private config(): Promise<oidc.Configuration> {
    this.configuration ??= oidc.discovery(
      new URL(GOOGLE_ISSUER),
      this.settings.clientId,
      { client_secret: this.settings.clientSecret, redirect_uris: [this.settings.redirectUri], response_types: ["code"] },
    );
    return this.configuration;
  }

  async createAuthorizationUrl(input: { redirectUri: string; state: string; nonce: string; codeChallenge: string }): Promise<string> {
    const client = await this.config();
    return oidc.buildAuthorizationUrl(client, {
      redirect_uri: input.redirectUri,
      scope: "openid email profile",
      response_type: "code",
      state: input.state,
      nonce: input.nonce,
      code_challenge: input.codeChallenge,
      code_challenge_method: "S256",
    }).href;
  }

  async verifyCallback(input: { callbackUrl: URL; redirectUri: string; state: string; nonce: string; codeVerifier: string }): Promise<GoogleVerifiedClaims> {
    const client = await this.config();
    // authorizationCodeGrant validates Google ID-token signature, issuer, audience and expiry
    // using discovery metadata; these expected checks bind this response to this browser flow.
    const tokens = await oidc.authorizationCodeGrant(client, input.callbackUrl, {
      expectedState: input.state,
      expectedNonce: input.nonce,
      pkceCodeVerifier: input.codeVerifier,
      idTokenExpected: true,
    }, { redirect_uri: input.redirectUri });
    const claims = tokens.claims();
    if (!claims || typeof claims.sub !== "string" || typeof claims.email !== "string" ||
      claims.email_verified !== true || (claims.iss !== GOOGLE_ISSUER && claims.iss !== "accounts.google.com") ||
      !Array.isArray(claims.aud) && claims.aud !== this.settings.clientId ||
      Array.isArray(claims.aud) && !claims.aud.includes(this.settings.clientId) ||
      typeof claims.exp !== "number" || claims.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error("Google ID token claims were not acceptable.");
    }
    const email = claims.email.normalize("NFC").trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || claims.sub.length > 255) {
      throw new Error("Google identity claims were not acceptable.");
    }
    return { subject: claims.sub, email, emailVerified: true, ...(typeof claims.name === "string" ? { name: claims.name.slice(0, 120) } : {}) };
  }
}

export function createGoogleOidcAdapter(settings = readGoogleOAuthConfig()): GoogleOidcAdapter | undefined {
  return settings ? new GoogleOidcClient(settings) : undefined;
}
