// Usage: npm run admin:hash -- 'your long admin password'
// Prints ADMIN_PASSWORD_HASH for your environment variables. The password itself is never stored.
import { hashPassword } from "../src/lib/admin-auth";

const pw = process.argv[2];
if (!pw) {
  console.error("Usage: npm run admin:hash -- 'your long admin password'");
  process.exit(1);
}
console.log(await hashPassword(pw));
