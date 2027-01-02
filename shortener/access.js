import { jwtVerify } from "jose";

// jose codes that mean "this token is not good". Anything else (for example a
// failed key download) is not an answer about the token and is thrown.
const REFUSED = new Set([
  "ERR_JWT_EXPIRED",
  "ERR_JWT_CLAIM_VALIDATION_FAILED",
  "ERR_JWS_SIGNATURE_VERIFICATION_FAILED",
  "ERR_JWS_INVALID",
  "ERR_JWT_INVALID",
  "ERR_JWKS_NO_MATCHING_KEY",
  "ERR_JOSE_ALG_NOT_ALLOWED"
]);

/** True when the request carries a valid Cloudflare Access token of the owner. */
export async function isOwner(request, { issuer, audience, owner, keys }) {
  if (!issuer || !audience || !owner) throw new Error("Access configuration is missing");
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "email"]
    });
    return String(payload.email).toLowerCase() === owner.toLowerCase();
  } catch (error) {
    if (REFUSED.has(error.code)) return false;
    throw error;
  }
}
