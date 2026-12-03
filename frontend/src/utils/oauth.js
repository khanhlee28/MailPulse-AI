const base64UrlEncode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

export async function createOAuthProof() {
  const browserNonceBytes = crypto.getRandomValues(new Uint8Array(32))
  const verifierBytes = crypto.getRandomValues(new Uint8Array(32))
  const codeVerifier = base64UrlEncode(verifierBytes)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier))

  return {
    browser_nonce: base64UrlEncode(browserNonceBytes),
    code_verifier: codeVerifier,
    code_challenge: base64UrlEncode(new Uint8Array(digest)),
  }
}

export function storeOAuthProof(flow, state, proof) {
  sessionStorage.setItem(`mailpulse_oauth_${flow}_${state}`, JSON.stringify(proof))
}

export function consumeOAuthProof(flow, state) {
  const key = `mailpulse_oauth_${flow}_${state}`
  const saved = sessionStorage.getItem(key)
  sessionStorage.removeItem(key)
  if (!saved) return null

  try {
    return JSON.parse(saved)
  } catch {
    return null
  }
}
