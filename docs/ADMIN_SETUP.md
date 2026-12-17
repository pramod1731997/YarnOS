# Administration and recovery

## Start on Windows

**Upgrading from 1.4, 2.5 or 3.0** — Close the old preview. Copy the old project folder somewhere safe. Back up your records first. Put the updated project files at the previous project path. Keep the original Edge profile. Opening a nested YarnOS folder or switching from F5 to a different browser can make old preview records appear missing. Browser data sits outside the project files.

| Goal | Steps | Storage |
| --- | --- | --- |
| Open the earlier preview data or try the screens | Open the folder containing this README in VS Code. Start **YarnOS · Single device** with F5. You can also open web/public/YarnOS.html directly for a separate test. | Local browser profile |
| Run a shared database on one Windows PC | Use Node.js 24. Double-click **Start-YarnOS.cmd** or choose **YarnOS · Shared server** in VS Code. Keep the window open. Browse to http://127.0.0.1:8787 and enter the first owner setup key printed in the terminal. | %USERPROFILE%\YarnOS-data\mill.sqlite |
| Let staff use company devices | Read [Factory Wi-Fi and recovery](#automatic-windows-lan-setup). Configure a private address and a trusted TLS certificate. Use Start-Factory-LAN.cmd after first owner setup. | Same server plus a device-local queue |

**Choose one source of records.** Browser mode and server mode are separate. To move old records into an empty server, first export an encrypted backup in the single-device Backup tab. Use Import-Offline.ps1 as described in the factory guide *before* creating a new server owner. Keep a copy of the export. A plain project ZIP does not contain your business data.

The server uses Node's built-in SQLite module. To check the local runtime, type `node --version` in the VS Code terminal. If needed, get Node 24 from [Node.js](https://nodejs.org/). Restart VS Code after installation.
## One PC

Use Node.js 24 with Start-YarnOS.cmd. Only the PC running the server can access the default address. Close the window to stop it. Data stays in the Windows user's YarnOS-data folder. Run all launchers as the same regular Windows user. Use the same data folder if switching between PC and LAN mode. Do not run two servers on the same database.

### Move an existing single-device workspace

1. Start the updated project using the same F5 configuration as before. Check that the expected accounts and machines are visible. In Backup choose a new password of at least 12 characters and download the encrypted JSON. Keep the password separately.
2. Stop the server. In a PowerShell terminal opened at the project folder, run the command below using your actual path. The password prompt hides input.
3. Start the server and sign in with the imported owner account. Compare accounts, machines and balances. After migration use only the server for new production entries.

```powershell
.\Import-Offline.ps1 -File "$env:USERPROFILE\Downloads\YarnOS-2026-12-13.json"
```

Import refuses to overwrite an existing workspace. Use an empty YARNOS_DATA directory for a separate recovery trial. Keep the previous folder until all records have been checked.

## Connect a factory device

The LAN launcher needs HTTPS. It requires a certificate for the factory hostname or private IP which is already trusted on the devices and the corresponding private key. Have the person managing your network prepare these. The project contains no private key. Never distribute the private key or the backup recovery key to tablets. Keep router port forwarding off.

1. Configure a static private IP for the PC on the factory Wi-Fi. Create the owner using the PC launcher first, then stop that server.
2. Put the PEM certificate chain in %USERPROFILE%\YarnOS-data\factory-cert.pem and the matching unencrypted private key in factory-key.pem in that same restricted folder. YARNOS_CERT and YARNOS_KEY can override these paths. Restrict Windows file permissions to the server account.
3. Run the following from PowerShell with your PC's private address. Allow port 8787 only from the intended factory network. The server does not change your firewall or router.

```powershell
$env:YARNOS_HOST = '192.168.1.20'
.\Start-Factory-LAN.cmd
```

4. Open the matching trusted URL on the PC and staff devices, for example https://factory.example.local:8787 if the certificate and private DNS use that name. Do not bypass certificate warnings. Use a normal browser profile. Install the site from the browser if offered.
5. Sign in to each company device as its helper or assigned worker. Confirm the correct motors appear. Reload once online, then test with Wi-Fi disconnected, using a test carton. A cached sign-in works with the same username and password for up to 24 hours from an online login. Sessions expire after approximately 30 minutes. A device must have loaded the app, successfully signed in and retained its site data before offline use.
6. Switch Wi-Fi back on and ensure the PC is running. Leave the page open while queued entries sync. Sign in online to check the result or retry a rejected entry with Sync now. Check the receipt, carton number and stock on the owner PC. Repeated submissions using the same queued operation ID are deduplicated. A second manually entered carton has a new ID.
7. Only packing works offline on a staff device. It records a local queue. The final number and printable barcode are issued after server acceptance. Print a pending slip and physically separate pending cartons and match them to the recorded order, motor and gross weight. Do not dispatch unlabelled cartons. Do not clear site storage or reset the device until the queue is empty.
8. Correct stock, missing rates or assignments before retrying rejected entries. For an unrecoverable rejection, export the rejected record to the owner and confirm the download before removing it from the queue. Check the server before any manual re-entry. The rejection export is JSON containing production data. Keep it private. There is no automatic re-assignment of disputed production.

The local server provides no remote internet access. Staff can continue entering without the owner present. A live remote owner dashboard when the PC is off requires an always-on host. Workplaces on different networks need a private connection to the same host. Never put multiple independent databases into production for one numbering series.

## Backups

The shared server creates a verified encrypted copy at owner setup and after the India calendar day changes. It catches up on the next start if powered off. It also has a Backup now button and a Backup-Now.cmd launcher. Files are AES-256-GCM encrypted. Shared offline drafts use separate encryption. Protect the live database and browser profile with BitLocker. Use managed devices, restricted Windows accounts and full-disk protection. A local browser profile cannot provide server-grade access separation.

Default locations under %USERPROFILE%\YarnOS-data

* mill.sqlite holds the live records. Do not manually copy a running database as a backup.
* backups contains the .yos files. See retention below.
* recovery.key is essential for .yos recovery. Save a separate protected copy away from the factory PC. Do not store the only copy beside the backups.
* setup.txt holds the initial owner setup key, which is only accepted for an empty workspace.

To store copies on another drive, set YARNOS_BACKUPS before launching the server. Use the same setting with Backup-Now.cmd. The app does not create a cloud copy. A backup on the same disk cannot protect against disk failure. Check Backup after each night and copy a verified file to another protected disk. Only posted records are backed up.

```powershell
$env:YARNOS_BACKUPS = 'D:\YarnOS-nightly'
.\Start-YarnOS.cmd
```

### Restore drill

Stop the server. Use a fresh PowerShell terminal in the project folder. Supply the real copy and key paths. Recovery refuses a non-empty workspace. The example uses a separate folder and port.

```powershell
$env:YARNOS_DATA = "$env:USERPROFILE\YarnOS-recovery-test"
$env:YARNOS_PORT = '8788'
node server/start.mjs restore "D:\YarnOS-nightly\your-file.yos" "E:\Protected\recovery.key"
.\Start-YarnOS.cmd
```

Verify staff, carton counts, supplier dues, payroll, last transactions and activity. The recovered database will use a new key for subsequent backups if its new directory lacks recovery.key. Preserve both keys for their corresponding generations. After a test close the terminal to remove its temporary environment variables. Never mix recovered and current carton series.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign in appears instead of owner setup | The current workspace already has an owner. Check the browser profile, URL and data folder before starting another workspace. Use Accounts for additional logins. |
| Page stays on Loading | Keep the entire web/public directory together. Use Edge on the PC or the trusted server URL on a tablet. Opening only the HTML attachment in a phone file manager can lose the scripts. |
| Old layout after updating | Sync pending entries first. Restart the server, close other tabs and reload twice online at the same URL. Avoid clearing site data. |
| A station is missing | Check unit, linked login, worker status, dated assignment, registered quality and running motor. Check the full station list beyond the first three shortcuts. |
| Save is blocked | Enter gross and actual tare including a zero if appropriate. Check cone count, tube kg, dated WIP, rate, assignment and payroll lock. |
| No final serial | Check pending entries on the original device. Reconnect to the same server and sign in again. Check receipts before entering a carton again. |
| Shared site is unreachable | Check the server window, private IP, port, trusted certificate and network. A phone's loopback address points to the phone itself. |
| Server appears empty after an update | Stop and verify the Windows user and YARNOS_DATA path. Keep the previous data folder and recovery key safe. |

## Automatic Windows LAN setup

Use the same Windows account as the server. Assign a static private IPv4 address on a **Private** network and run PowerShell 7.2+ with Windows PKI commands. Older PowerShell versions use OpenSSL 3 for this one-time certificate step. It is independent of the Node runtime. In elevated Windows PowerShell run the following, substituting your own IP. An optional -HostName must resolve locally to that address.

```powershell
.\Setup-Factory-LAN.ps1 -Address 192.168.1.20
```

Choose a strong CA passphrase. Store the factory-authority directory and passphrase separately offline. Transfer only YarnOS-Factory-RootCA.cer over a trusted channel and compare its SHA-256 fingerprint. Install it as a trusted CA on managed tablets and the PC. Do not install other CAs or share a private key. Start the LAN launcher as a regular user with YARNOS_HOST set as above. Review existing broad firewall exceptions separately. The new inbound rule is limited to the static IP, selected interface, private subnet and port. Remove that rule with `Remove-NetFirewallRule -Name YarnOS-Factory-8787` if retiring the server. Plan certificate renewal before 365 days. The script refuses to overwrite existing files or rules.

## Upgrade and rollback

Keep your verified 3.0 archive and recovery.key on protected storage. Allow space for a full migration copy and the new database. On startup SQLite writes mill.sqlite.v30.bak before converting an existing workspace. The migration checks reconstructed data inside a transaction. Stop on any error, preserve all files and investigate the copy. To roll back before new writes, start 3.0 in an empty folder with a copy of the .v30.bak named mill.sqlite. Reconcile any newer activity separately before switching. Never replace an open database. A 3.1 archive restores into 3.1. For a .yos file the import script accepts -File and -RecoveryKey.

Default retention keeps one verified daily copy for 30 distinct India dates and one for 12 distinct months, plus the latest verified copy. Set YARNOS_BACKUP_KEEP_DAILY and YARNOS_BACKUP_KEEP_MONTHLY to nonnegative integers. Configure YARNOS_BACKUP_MIRROR_DIR for a second copy. Mirror files require separate retention. Verify the mirror and recovery drill after setup. Each launcher must inherit the same environment variables.

## Access and notifications

The server session lasts 30 minutes. The interface locks after about 29 minutes. Managed staff browsers also receive a packing-only HttpOnly cookie valid for 30 days. Signing out locks the UI while encrypted pending drafts can still upload. Device revocation or disabling the account invalidates that credential. Keep the page open for immediate online events and periodic retries. Offline UI login is limited to 24 hours. Revocation takes effect at the server, so collect the device to block further offline use. After a restore sign in again online. Never share queue.key. Portable archives exclude sync credentials.

Set YARNOS_ALERT_WEBHOOK_URL in the server environment only for a trusted HTTPS endpoint. Optionally set YARNOS_TELEGRAM_CHAT_ID and use the Telegram sendMessage endpoint with your bot token. Keep the URL out of Git, logs and screenshots. Use Alerts → Send test alert. Failure, overdue counts, low raw stock and rejected queue entries send operational codes. Test with a private receiver. Delivery needs network access and a running server. Check local alerts independently.

## Windows backup receiver

1. On the factory PC sign in as owner over HTTPS. Under Backups, first download a copy using your owner password and a separate long backup passphrase. Save that passphrase separately from the computer and from the downloaded files. Test the copy with the verification form. Decryption alone does not prove a full restore.
2. Pair the PC in Backups using the backup passphrase and download **Backup-YarnOS.ps1**. Treat the pairing code as private. A paired PC can fetch the latest encrypted archive. It cannot sign in or decrypt the archive using that code alone.
3. Review the script and run it under the normal Windows account that will receive backups. In PowerShell from its download folder run `./Backup-YarnOS.ps1`. If Windows policy blocks the script, have your administrator review it. Keep manual downloads going until installation succeeds.
4. Enter the exact HTTPS site address, a local folder such as `D:\YarnOS-Backups`, and the pairing code when prompted. The script checks the first download before installing a task. Verify the resulting JSON file in YarnOS. The pairing code stored on disk is protected by Windows for this account.
5. Check Task Scheduler and `%LOCALAPPDATA%\YarnOS\Receiver\backup.log` after the next run. The task runs at 01:15 local time and at sign-in. The PC needs to be online and the Windows account signed in. A missed night can be caught up at login using the latest available copy. Check the archive timestamp. A fetch time does not prove a successful disk write.
6. Check available disk space periodically. The receiver leaves old local copies in place. Keep a separate offline copy. Revoke the pairing in YarnOS if the PC is lost or replaced. Pairing another PC replaces the current pairing. Existing copies still need their original passphrase.

For a restore drill use a separate empty data directory. Supply the archive passphrase via YARNOS_IMPORT_PASSWORD to the restore process only. Clear the variable afterwards. Verify carton counts, unpaid balances and access before any switch. Unsynced tablet entries are outside the server backup.
