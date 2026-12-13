# Factory Wi-Fi, offline entry and recovery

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

1. Reserve a stable private IP for the PC on the factory Wi-Fi. Create the owner using the PC launcher first, then stop that server.
2. Put the PEM certificate chain in %USERPROFILE%\YarnOS-data\factory-cert.pem and the matching unencrypted private key in factory-key.pem in that same restricted folder. YARNOS_CERT and YARNOS_KEY can override these paths. Restrict Windows file permissions to the server account.
3. Run the following from PowerShell with your PC's private address. Allow port 8787 only from the intended factory network. The server does not change your firewall or router.

```powershell
$env:YARNOS_HOST = '192.168.1.20'
.\Start-Factory-LAN.cmd
```

4. Open the matching trusted URL on the PC and staff devices, for example https://factory.example.local:8787 if the certificate and private DNS use that name. Do not bypass certificate warnings. Use a normal browser profile. Install the site from the browser if offered.
5. Sign in to each company device as its helper or assigned worker. Confirm the correct motors appear. Reload once online, then test with Wi-Fi disconnected, using a test carton. A cached sign-in works with the same username and password for up to 24 hours from an online login. Sessions expire after approximately 30 minutes. A device must have loaded the app, successfully signed in and retained its site data before offline use.
6. Switch Wi-Fi back on and ensure the PC is running. If the server session expired, sign in online. Use Sync now. Check the receipt, carton number and stock on the owner PC. Repeated submissions using the same queued operation ID are deduplicated. A second manually entered carton has a new ID.
7. Only packing works offline on a staff device. It records a local queue. The final number and printable barcode are issued after server acceptance. Physically separate pending cartons and match them to the recorded order, motor and gross weight. Do not dispatch unlabelled cartons. Do not clear site storage or reset the device until the queue is empty.
8. Correct stock, missing rates or assignments before retrying rejected entries. For an unrecoverable rejection, export the rejected record to the owner and confirm the download before removing it from the queue. Check the server before any manual re-entry. The rejection export is JSON containing production data. Keep it private. There is no automatic re-assignment of disputed production.

The local server provides no remote internet access. Staff can continue entering without the owner present. A live remote owner dashboard when the PC is off requires an always-on host. Workplaces on different networks need a private connection to the same host. Never put multiple independent databases into production for one numbering series.

## Backups

The shared server creates a verified encrypted copy at owner setup and after the India calendar day changes. It catches up on the next start if powered off. It also has a Backup now button and a Backup-Now.cmd launcher. Files are AES-256-GCM encrypted. The database itself, local browser workspace and pending packing drafts are not encrypted by this backup feature. Use managed devices, restricted Windows accounts and full-disk protection. A local browser profile cannot provide server-grade access separation.

Default locations under %USERPROFILE%\YarnOS-data

* mill.sqlite holds the live records. Do not manually copy a running database as a backup.
* backups contains the .yos files. Copies accumulate until you remove them manually.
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
