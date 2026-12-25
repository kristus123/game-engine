# Documentation guide

Keep setup and subsystem notes in their owning documentation folders. Host-specific deployment examples are not portable defaults; call out their target environment and inspect scripts before suggesting execution.

`documentation/README.md` is the setup and deployment entry point. `documentation/aseprite/` covers the export CLI; `documentation/capacitor/` is experimental Android packaging; `documentation/vps/` contains host-specific server notes. The VPS initializer changes SSH, firewall, Nginx, and systemd settings and must be reviewed before use.

Do not put credentials, private keys, machine-specific paths, or local `Secrets.js` contents in tracked docs. Update this guide when the safety or operational behavior of documented commands changes.
