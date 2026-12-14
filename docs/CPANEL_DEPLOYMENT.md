# Deploy Tiyma to cPanel

This guide targets the cPanel account `tiymair1` and the domain `tiyma.ir`.
The app needs Node.js 22.13 or newer because it uses the built-in `node:sqlite`
module. Confirm that version is available in **Setup Node.js App** before
creating the application.

## Install from a ZIP instead of Git

1. In cPanel **File Manager**, open the account's home directory (one level
   above `www`/`public_html`) and create `tiyma-app`.
2. Upload `Tiyma-cpanel.zip` into `tiyma-app` and choose **Extract** there. The
   ZIP contains the project files at its root, so `package.json` and `app.js`
   should be directly inside `tiyma-app`.
3. Continue with **Create the Node.js application** below.

Do not extract into `www`. ZIP installs do not have a Git checkout, so the
`.cpanel.yml` task is not used. After creating the Node app, activate the
virtual environment using the command shown in Setup Node.js App, then run:

```sh
cd /home/tiymair1/tiyma-app
npm install --include=dev
npm run build
```

Finally, use the app's **Restart** button in Setup Node.js App.

## 1. Let cPanel read the GitHub repository

The cPanel key is for **reading** the private GitHub repository. The public key
is `/home/tiymair1/.ssh/id_rsa.pub`; never copy or share `id_rsa` itself.

1. In GitHub, open `Rzaphlvan/Gheychi` → **Settings** → **Deploy keys** → **Add
   deploy key**.
2. Name it `Tiyma cPanel` and paste the complete one-line contents of
   `id_rsa.pub`. Leave **Allow write access** off; cPanel only needs to pull.
3. In cPanel → **Git Version Control**, clone
   `git@github.com:Rzaphlvan/Gheychi.git` into `tiyma-app` in your home
   directory. Use this canonical URL, not the Windows-only `github-gheychi`
   SSH alias.

## 2. Create the Node.js application

Keep the Git checkout and Node application root in `/home/tiymair1/tiyma-app`,
outside `www`/`public_html`. Do not copy the repository, `node_modules`, or
`.next` into `www`; this project needs the Node server for its pages and API.

Your `www` directory already has a PHP `index.php`, a 2.19 KB `.htaccess`,
SitePro files, and `.well-known`. Do not delete or replace those files by hand.
Before creating the Node app, make a copy of `www/.htaccess` in cPanel File
Manager. Setup Node.js App needs to configure Passenger routing for the domain;
preserve the existing rules and verification files. If the PHP page still opens
after the Node app is created, the Passenger routing needs to be merged with
the existing `.htaccess` rules rather than replacing the whole file.

In cPanel → **Setup Node.js App**, create an application with:

| Setting | Value |
| --- | --- |
| Node.js version | 22.13 or newer |
| Application mode | Production |
| Application root | `tiyma-app` |
| Application URL | `tiyma.ir` at `/` |
| Application startup file | `app.js` |

Add these environment variables in the application settings:

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `TIYMA_DB_PATH` | `/home/tiymair1/tiyma-data/tiyma.sqlite` |

Create the `tiyma-data` directory under the account home directory in File
Manager or Terminal. This keeps the live database outside the Git checkout.

## 3. Build and start

For Git installs, the repository includes `.cpanel.yml` for cPanel's deployment
action. Its task activates the Node 22 environment, installs project
dependencies, builds Next.js, and asks Passenger to restart the app. For ZIP
installs, use the Terminal commands above and the **Restart** button instead.

For the first deployment, use **Git Version Control → Manage → Pull or Deploy →
Deploy HEAD Commit**. If the task fails because the Node environment path on
this server differs, copy the activation command shown in Setup Node.js App and
update the path in `.cpanel.yml`; the expected command is similar to:

```sh
source /home/tiymair1/nodevenv/tiyma-app/22/bin/activate
```

After deploying, visit `https://tiyma.ir`. Make sure the domain has a valid SSL
certificate in cPanel.

## 4. Configure customer sign-in

Production does not seed demo accounts, and it does not expose one-time
passwords in logs. To enable phone sign-in, set `TIYMA_SMS_PROVIDER=kavenegar`
and `TIYMA_SMS_API_KEY` in the Node.js application's environment variables
using a key from your Kavenegar account. Do not put that key in Git. Without an
SMS provider, OTP requests return an error and no code is logged.

The separate WebSocket demo server in `server/ws-server.mjs` is not started by
this cPanel app. The web/API app runs through Passenger; deploy a separate
WebSocket service only if the Android client needs live updates.
