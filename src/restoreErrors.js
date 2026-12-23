// Keep parser details, names and arbitrary file contents out of the UI.
export function restoreMessage(error) {
  const reason = {
    "Damaged backup": "The checksum changed. Try an untouched copy of the ZIP.",
    "File integrity check failed":
      "A photo failed verification. Try another backup.",
    "Incomplete backup":
      "Part of the backup is missing. Use the original Event ZIP.",
    "Missing archive": "Choose the complete Event ZIP, not the JSON inside it.",
    "Invalid archive": "Use the original RollDue ZIP without repacking it.",
    "Too large": "Choose a backup up to 768 MiB.",
  };
  return (
    "Cannot restore this file. " +
    (Object.hasOwn(reason, error?.message)
      ? reason[error.message]
      : "Choose a RollDue plan, metadata file or Event ZIP up to 768 MiB.")
  );
}

export function archiveFilter() {
  const names = new Set();
  let total = 0;
  return (entry) => {
    total += entry.originalSize;
    if (total > 768 * 1024 ** 2) throw Error("Too large");
    if (
      entry.originalSize > 100 * 1024 ** 2 ||
      entry.originalSize !== entry.size ||
      entry.compression !== 0 ||
      names.has(entry.name) ||
      names.size >= 65534
    )
      throw Error("Invalid archive");
    names.add(entry.name);
    return true;
  };
}
