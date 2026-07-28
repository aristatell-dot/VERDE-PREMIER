# Security Specification

## Data Invariants
1. A user can only access their own store's data (`users/{userId}/**`) if they are the user identified by `userId` or they are a superadmin/owner.
2. Store data (products, categories, etc.) must reside under `/users/{userId}/`.
3. Subscriptions are globally readable by signed-in users (to check activation) but only writable by superadmins/owner.
4. The user `acsinc10@gmail.com` is the system owner and has full access.

## The Dirty Dozen Payloads (Potential Attacks)
1. User A trying to read User B's products.
2. User A trying to write products to User B's store.
3. Non-admin trying to create a subscription.
4. User trying to change their own role to 'superadmin'.
5. User trying to change their `storeId` to hijack another store.
6. Malicious payload with 1MB string in product name.
7. Deleting a subscription without being an admin.
8. Writing to a random top-level collection that doesn't exist.
9. Impersonating the owner by setting `email` field in a profile doc (rules must check `request.auth.token.email`).
10. Rapidly updating a document to cause resource exhaustion (needs rate limiting/size checks).
11. Orphaned products (products created without a valid store/user parent).
12. Injecting malicious IDs with special characters to bypass path variables.
