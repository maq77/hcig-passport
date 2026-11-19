Subject: Website chat emails: one setup in Microsoft 365

Hi Irina,

Could your Microsoft 365 admin do one setup, about 20 minutes? Then every website chat request reaches adriatic@ and operation@ in the Inbox, as internal TMASI mail.

The website will send from no-reply@tmasi.net inside your Microsoft 365. Nobody needs to read that mailbox.

1. Exchange admin center > Recipients > Mailboxes > Add a shared mailbox.
   Name: TMASI Website. Email: no-reply@tmasi.net. A shared mailbox needs no licence.
2. Microsoft Entra admin center > App registrations > New registration.
   Name: TMASI Website. Single tenant. No redirect URI.
3. In the app: API permissions > Add a permission > Microsoft Graph > Application permissions > Mail.Send.
   Then click "Grant admin consent".
4. Limit the app to the no-reply@tmasi.net mailbox only (Application Access Policy or RBAC for Applications).
   It must not be able to send as anyone else.
5. In the app: Certificates & secrets > New client secret, 24 months. Copy the Value.

Please send me:
- Directory (tenant) ID
- Application (client) ID
- The secret Value, in a separate message, not in this email thread.

When I have them, I connect the website and send one test to adriatic@ and operation@.

Thanks,
Mohamed
