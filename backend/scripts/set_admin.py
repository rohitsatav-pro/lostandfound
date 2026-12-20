"""Grant a server-controlled role to an existing user (Firebase custom claim).

Run from the backend folder:
    python scripts/set_admin.py someone@example.com            (admin)
    python scripts/set_admin.py guard@example.com security     (security desk)

The person must have registered first and must log out and back in to receive the claim.
There is deliberately no web route for this: only someone holding the service account can run it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from firebase_admin import auth  # noqa: E402

from firebase_admin_setup import init_firebase  # noqa: E402


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit("Usage: python scripts/set_admin.py <email> [admin|security]")
    role = sys.argv[2] if len(sys.argv) == 3 else "admin"
    if role not in ("admin", "security"):
        sys.exit("Role must be 'admin' or 'security'.")
    if not init_firebase():
        sys.exit("Firebase Admin not initialised. Check GOOGLE_APPLICATION_CREDENTIALS in backend/.env")
    user = auth.get_user_by_email(sys.argv[1])
    auth.set_custom_user_claims(user.uid, {"role": role})
    print(f"Role '{role}' granted to {user.email}. Ask them to log out and log in again.")


if __name__ == "__main__":
    main()
