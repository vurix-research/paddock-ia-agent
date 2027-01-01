#!/bin/bash

# An upgrade is not a removal: the old package's script runs then too ($1 is "upgrade" for deb, 1 or more for rpm), and
# whatever the new package just set up (links, AppArmor profile) must stay.
case "$1" in
  upgrade|failed-upgrade|[1-9]*) exit 0 ;;
esac

# Delete the link to the binary
# update-alternatives --remove <name> <path>: 'path' must be the registered alternative binary,
# not the generic symlink — see https://man7.org/linux/man-pages/man1/update-alternatives.1.html
if type update-alternatives >/dev/null 2>&1; then
    update-alternatives --remove '${executable}' '/opt/${sanitizedProductName}/${executable}'
else
    rm -f '/usr/bin/${executable}'
fi

APPARMOR_PROFILE_DEST='/etc/apparmor.d/${executable}'

# Remove and unload apparmor profile.
if [ -f "$APPARMOR_PROFILE_DEST" ]; then
  # Unload the profile from the running kernel before deleting the file so the
  # policy is not left enforced until the next reboot.  Mirror the chroot guard
  # used in the after-install script — live AppArmor operations are not
  # meaningful inside a chroot.
  # https://wiki.debian.org/AppArmor/HowToUse
  if apparmor_status --enabled > /dev/null 2>&1; then
    if ! { [ -x '/usr/bin/ischroot' ] && /usr/bin/ischroot; } && hash apparmor_parser 2>/dev/null; then
      apparmor_parser --remove "$APPARMOR_PROFILE_DEST" || true
    fi
  fi
  rm -f "$APPARMOR_PROFILE_DEST"
fi

# The links made on install, only if they still point at this app.
for nombre in paddock paddock-run; do
  if [ -L "/usr/bin/$nombre" ] && [ "$(readlink "/usr/bin/$nombre")" = '/opt/${sanitizedProductName}/resources/app.asar.unpacked/bin/'"$nombre" ]; then
    rm -f "/usr/bin/$nombre"
  fi
done

# The .rpm does not own its folders, so they would stay behind. Only empty ones, only inside the app's folder.
if [ -d '/opt/${sanitizedProductName}' ]; then
  find '/opt/${sanitizedProductName}' -depth -type d -empty -delete 2>/dev/null || true
fi
