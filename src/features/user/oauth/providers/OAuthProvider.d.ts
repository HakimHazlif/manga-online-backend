export interface OAuthProvider {
  getOAuthTokens(code: string, codeVerifier?: string): Promise<void>
  getUser(): Promise<AxiosResponse>
}
