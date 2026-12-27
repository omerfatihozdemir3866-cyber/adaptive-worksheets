# Turning on Google Drive backup and Sheets export

This is optional and only the person who publishes the site has to do it, once. The ID in `js/config.js` only works on this project's own site. On your copy, replace it with your own, or set it to `''` to hide the Google buttons; everything else works without it.

1. Open the [Google Cloud console](https://console.cloud.google.com/) and create a project.
2. **APIs & Services → Library**: enable **Google Drive API** and **Google Sheets API**.
3. **Google Auth Platform**: fill in the app name and contact address, choose **External**, and under **Data access** add only `https://www.googleapis.com/auth/drive.file`. Link to `privacy.html` on your site as the privacy policy.
4. **Clients → Create client → Web application**. Under *Authorized JavaScript origins* add your site's origin without a path, for example `https://your-name.github.io`, and `http://localhost:8080` for testing.
5. Copy the **client ID** into `googleClientId` in `js/config.js`, run `npm run stamp`, and publish. Never put the client *secret* in this project; it is not needed.
6. While the app is in *Testing*, only accounts on the *Test users* list can connect. Choose **Publish app** when you are ready. `drive.file` is a non-sensitive scope, so Google's full verification is not mandatory; brand verification is needed for the app's name and logo to appear on the consent screen.

Try it with two browsers signed in to the same account: solve a test in each, press the cloud button in both, and check that both report cards show both tests.

The access token lasts about an hour and is never stored, so the app may ask for a tap on the cloud button to sync again later.
