class ServerTimeoutError extends Error {
  constructor(message) {
    super(message);
    this.name = "ServerTimeoutError";
  }
}

function kirimNilaiKePusat(npm, kelas, dataNilai, statusServer) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (statusServer === "OK") {
        resolve({ pesan: "Sinkronisasi nilai sukses", mahasiswa: npm, kelas: kelas, data: dataNilai });
      } else if (statusServer === "TIMEOUT") {
        reject(new ServerTimeoutError("Server pusat tidak merespons (Timeout)!"));
      } else {
        reject(new Error("Koneksi database pusat terputus!"));
      }
    }, 500);
  });
}

async function eksekusiSinkronisasi(npm, kelas, dataNilai, statusServer) {
  const id = `[Kelas ${kelas} - ${npm}]`;
  try {
    const hasil = await kirimNilaiKePusat(npm, kelas, dataNilai, statusServer);
    console.log(`${id} ` + JSON.stringify(hasil));
  } catch (error) {
    if (error instanceof ServerTimeoutError) {
      console.log(`${id} [PERINGATAN LOKAL] ` + error.message + " (Silakan coba lagi nanti)");
    } else {
      console.log(`${id} [CRITICAL LOG] Error diteruskan ke Global Handler...`);
      throw error;
    }
  } finally {
    console.log(`${id} [FINALLY] Menutup sesi koneksi database & membersihkan cache...`);
  }
}

async function main() {
  const npm = "251713466";
  const kelas = "B";
  const id = `[Kelas ${kelas} - ${npm}]`;

  console.log("--- Skenario a: TIMEOUT ---");
  await eksekusiSinkronisasi(npm, kelas, null, "TIMEOUT");

  console.log("--- Skenario b: DB_DOWN ---");
  try {
    await eksekusiSinkronisasi(npm, kelas, null, "DB_DOWN");
  } catch (err) {
    console.log(`${id} [GLOBAL HANDLER] Menangkap fatal error: ` + err.message);
  }

  console.log("--- Skenario c: OK ---");
  await eksekusiSinkronisasi(npm, kelas, { matkul: "PBO", nilai: "A" }, "OK");
}

main();