import { Zip, ZipPassThrough } from "fflate";
// On supporting browsers the sink is a user-selected file. Else spool immutable
// Blob parts so only one read chunk at a time needs a new JS array.
export async function streamArchive(entries, name, download) {
  let sink =
    window.showSaveFilePicker &&
    entries.reduce((n, [, f]) => n + f.size, 0) > 80000000
      ? await (
          await window.showSaveFilePicker({
            suggestedName: name + ".zip",
            types: [
              {
                description: "ZIP archive",
                accept: { "application/zip": [".zip"] },
              },
            ],
          })
        ).createWritable()
      : null;
  let chunks = [],
    chain = Promise.resolve(),
    error;
  let zip = new Zip((err, data) => {
    if (err) {
      error = err;
      return;
    }
    if (sink) chain = chain.then(() => sink.write(data));
    else chunks.push(new Blob([data]));
  });
  try {
    for (let [key, blob] of entries) {
      let file = new ZipPassThrough(key);
      zip.add(file);
      let reader = blob.stream().getReader();
      while (true) {
        let { done, value } = await reader.read();
        file.push(value || new Uint8Array(), done);
        await chain;
        if (error) throw error;
        if (done) break;
      }
    }
    zip.end();
    await chain;
    if (error) throw error;
    if (sink) await sink.close();
    else download(new Blob(chunks, { type: "application/zip" }), name + ".zip");
  } catch (e) {
    zip.terminate();
    await sink?.abort().catch(() => {});
    throw e;
  }
}
