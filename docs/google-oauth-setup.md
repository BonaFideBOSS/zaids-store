# Google OAuth Setup for Better Auth

## Prerequisites

- A Google account
- Access to [Google Cloud Console](https://console.cloud.google.com/)

## 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown at the top of the page
3. Click **New Project**
4. Enter a project name (e.g., `zaids-store`)
5. Click **Create**
6. Select the new project from the project dropdown

## 2. Enable Google Identity API

1. Navigate to **APIs & Services > Library** ([direct link](https://console.cloud.google.com/apis/library))
2. Search for **Google Identity Services** or **Google+ API**
3. Click on the result and press **Enable**

> Note: For new projects, the basic OAuth identity flow often works without explicitly enabling an API. If sign-in fails, come back and enable the **Google Identity Services** API.

## 3. Configure OAuth Consent Screen

1. Navigate to **APIs & Services > OAuth consent screen** ([direct link](https://console.cloud.google.com/apis/credentials/consent))
2. Select **External** user type (unless you have a Google Workspace org and want internal-only)
3. Click **Create**
4. Fill in the required fields:
   - **App name** -- your application name
   - **User support email** -- your email
   - **Developer contact information** -- your email
5. Click **Save and Continue**
6. On the **Scopes** screen, click **Add or Remove Scopes** and add:
   - `email`
   - `profile`
   - `openid`
7. Click **Save and Continue**
8. On the **Test users** screen, add any Google accounts you want to test with while the app is in "Testing" mode
9. Click **Save and Continue**, then **Back to Dashboard**

## 4. Create OAuth 2.0 Client ID

1. Navigate to **APIs & Services > Credentials** ([direct link](https://console.cloud.google.com/apis/credentials))
2. Click **+ Create Credentials > OAuth client ID**
3. Set **Application type** to **Web application**
4. Enter a name (e.g., `zaids-store-web`)
5. Under **Authorized JavaScript origins**, add:
   - `http://localhost:3000` (development)
   - `https://yourdomain.com` (production)
6. Under **Authorized redirect URIs**, add:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://yourdomain.com/api/auth/callback/google` (production)
7. Click **Create**

## 5. Set Authorized Redirect URIs

The redirect URI must match **exactly** what Better Auth expects. The format is:

```
{BASE_URL}/api/auth/callback/google
```

| Environment | Redirect URI |
|---|---|
| Development | `http://localhost:3000/api/auth/callback/google` |
| Production | `https://yourdomain.com/api/auth/callback/google` |

Do **not** add a trailing slash. The URI is case-sensitive and must match character-for-character.

## 6. Copy Credentials to .env

After creating the OAuth client, Google will display the **Client ID** and **Client Secret**. Add them to your `.env` file:

```env
GOOGLE_CLIENT_ID=your-client-id-here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret-here
```

You can retrieve these later from **APIs & Services > Credentials** by clicking on your OAuth 2.0 Client ID.

## Troubleshooting

### `redirect_uri_mismatch`

The redirect URI sent by your app does not match any URI registered in Google Cloud Console.

- The URI must match **exactly**, including protocol (`http` vs `https`), port, path, and the absence of a trailing slash
- Development must use `http://localhost:3000/api/auth/callback/google`
- Production must use `https://yourdomain.com/api/auth/callback/google`
- After adding or changing a redirect URI in the Console, wait a few minutes for it to propagate

### `access_denied`

The user was not allowed to sign in.

- If your OAuth consent screen is in **Testing** mode, only users listed as test users can sign in. Add the Google account to the test users list or publish the app
- Verify the consent screen has the `email`, `profile`, and `openid` scopes added
- Check that the consent screen is not set to **Internal** if you need external users

### `invalid_client`

The client ID or secret is wrong.

- Confirm `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in your `.env` match the values in Google Cloud Console exactly
- Make sure there are no extra spaces or newline characters in the env values
- Verify you are using credentials from the correct Google Cloud project

### OAuth Consent Screen in "Testing" Mode

While the consent screen is in **Testing** mode:

- Only Google accounts explicitly added as **test users** can complete sign-in
- Other accounts will see an error or a warning screen that blocks access
- To allow any Google account to sign in, click **Publish App** on the OAuth consent screen page
- Publishing may require Google verification if you request sensitive scopes, but the basic `email`, `profile`, and `openid` scopes typically do not require verification
