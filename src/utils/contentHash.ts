/**
 * Spatial hashing: SHA-256 hash of string content for the semantic tracking ledger.
 * Used to produce content_hash in agent trace ranges and for verification.
 */

import crypto from "crypto"

/**
 * Returns the SHA-256 hash of the given string content (UTF-8), in hexadecimal.
 */
export function sha256Content(content: string): string {
	return crypto.createHash("sha256").update(content, "utf8").digest("hex")
}
