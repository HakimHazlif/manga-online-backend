export type OAuthTokens = { accessToken: string; idToken?: string }

export interface OAuthProvider {
  getOAuthTokens(code: string, codeVerifier?: string): Promise<OAuthTokens>
  getUser({ accessToken, idToken }: OAuthTokens): Promise<any>
}
