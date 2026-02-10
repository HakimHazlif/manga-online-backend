import crypto from 'crypto'

export class PKCEService {
  generateVerifier() {
    return crypto.randomBytes(32).toString('base64url')
  }

  generateChallenge(verifier: string) {
    return crypto.createHash('sha256').update(verifier).digest('base64url')
  }

  generatePair() {
    const verifier = this.generateVerifier()
    return {
      verifier,
      challenge: this.generateChallenge(verifier)
    }
  }
}
