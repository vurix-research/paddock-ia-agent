#!/bin/sh
# %posttrans of the .rpm: runs after the OLD package's uninstall script. Packages up to 0.1.9 removed the command link there on
# every upgrade, so it is put back here when it is missing.
app='/opt/Paddock-Terminal-Dashboard/paddock-terminal-dashboard'
enlace='/usr/bin/paddock-terminal-dashboard'
[ -x "$app" ] && [ ! -e "$enlace" ] || exit 0
if command -v update-alternatives >/dev/null 2>&1; then update-alternatives --install "$enlace" paddock-terminal-dashboard "$app" 100 && exit 0; fi
ln -sf "$app" "$enlace"
