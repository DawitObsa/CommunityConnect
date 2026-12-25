/** Only these fixed messages are shown, so a crafted URL cannot inject text. */
const messages = {
  "check-email": "If that address can be used, we have sent an email with the next step.",
  "bad-credentials": "Email or password is incorrect, or the email is not yet confirmed.",
  "bad-email": "Enter a valid email address.",
  "bad-password": "Passwords must match and be 12 to 72 characters.",
  "bad-name": "Enter a name of up to 120 characters.",
  "bad-link": "That link is invalid or has expired. Request a new one.",
  "signed-out": "You have signed out.",
  "password-updated": "Your password was updated.",
  saved: "Your changes were saved.",
  denied: "You do not have permission to do that, or it is no longer available.",
  duplicate: "That already exists.",
  invalid: "That change is not allowed. Check the values; an organization must keep one super administrator.",
  joined: "You have joined the organization.",
  rejected: "You declined the invitation.",
  failed: "Something went wrong. Please try again.",
  unavailable: "Sign-in is not available because the authentication service is not configured.",
} as const;

export type MessageCode = keyof typeof messages;

export const messageFor = (code: unknown) =>
  typeof code === "string" && Object.hasOwn(messages, code) ? messages[code as MessageCode] : null;
