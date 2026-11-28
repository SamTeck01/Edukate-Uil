# Screen 02 — Registration


## Purpose
Allow a new student to create an account.

## Fields
- Full name
- Email address
- Password
- Confirm password
- Department
- Academic level

## Behaviour
- Validate the email address and required fields.
- Show password requirements clearly and provide a show/hide control.
- Confirm password must match the password.
- Department and level should be selected from available options.
- Require agreement to the platform terms and privacy policy.
- Show a loading state while submitting.
- After successful registration, continue to onboarding or email verification, depending on the account flow.

## Acceptance criteria
- Incomplete required fields cannot be submitted.
- Invalid email addresses and password mismatches are clearly identified.
- Duplicate email registration is handled properly.
- Passwords are hidden by default.
- Repeated submissions are prevented while processing.
- Successful registration creates an account and opens the correct next screen.
