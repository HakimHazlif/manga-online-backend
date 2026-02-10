import crypto from 'crypto'

export class OAuthStateService {
  generate(provider: 'google' | 'x', verifier?: string) {
    return Buffer.from(
      JSON.stringify({
        provider,
        timestamp: Date.now(),
        random: crypto.randomBytes(16).toString('hex'),
        code_verifier: verifier
      })
    ).toString('base64')
  }

  parse(state: string) {
    return JSON.parse(Buffer.from(state, 'base64').toString('utf-8'))
  }
}
