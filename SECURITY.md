# Security

If you find a security problem in Volt (for example a way for a website to make Volt do something it should not), please **do not open a public issue**.

Use GitHub's **Report a vulnerability** button under the *Security* tab of this repository, or open an issue that only says you have a security report and ask for a private way to send it.

Please include the Volt version, what you did, and what happened. You should get an answer within a few days.

## What is already in place

- The browser extension and Volt talk over `127.0.0.1` only, with a key made on your PC.
- Updates are signed. Volt refuses an update that does not match its key.
- Volt never starts a downloaded program by itself.
