import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

const FOLDERS = {
  "lite-2000": [
    { id: "1ijKZ-VNHoBabyb0FS0OqvvTMjSC1cMcV", name: "IMG_1838" },
    { id: "1ZIYo5jDKJd4gEEk4OohGj9BX-5etPwee", name: "IMG_1839" },
    { id: "1y9vNFAA6LCa61l62raUp2jDeiGatzvep", name: "IMG_1841" },
    { id: "1tZzoXK1mwMCpJdOEbL49j0MmQQKBHEnS", name: "IMG_1842" },
    { id: "1DIFgBfBxK22HcyUlovaeuMtqYnt6jPbE", name: "IMG_1843" },
    { id: "1MD4QlDkDSZ5iDVaIBEFh4sxxD4TWVgT8", name: "IMG_1844" },
    { id: "1qTh2oX9clxLEgmhbSrrulWPPa_onTyGG", name: "IMG_1845" },
    { id: "1QH0jtXuMyyuz4YNxPVA0k1AVSnkYmdYr", name: "IMG_1846" },
    { id: "1dx0LGtWHi2XZlmi7E8Ts3qkhqQiXHmjr", name: "IMG_1848" },
    { id: "1ZY4DMxsjejjuf9a055L1MqCykNsCL70Y", name: "IMG_1849" },
  ],
  "ultra-2500": [
    { id: "1WfkMNeijFU-lPSNJvtnr_YoUzfcTRWIm", name: "IMG_1852" },
    { id: "163El2S1ST5W24nNC0-Q0w2sFtE0FdAhj", name: "IMG_1853" },
    { id: "1QlFMnyBIuJ7srUdbnQZbjxZ1QLoTBPDM", name: "IMG_1854" },
    { id: "19fxzbElKn02yjgHng2gA_XxvX_m9eTXW", name: "IMG_1855" },
    { id: "1k1OYh_GL3pHDOL3UGRbqhKYhPMXlNUA7", name: "IMG_1856" },
    { id: "1doiVaWNRNoKhmgP-FV-T5eNHE7Um5YGL", name: "IMG_1858" },
    { id: "15zmsNml9d_YcDmKORQLaumEQ7y8fXK7i", name: "IMG_1859" },
    { id: "1bCEnsfty9ftRR5fk6gcbMqn_WsLoqpx7", name: "IMG_1860" },
    { id: "1RO8zFGw7xu3p7ZIhQbBW2G07XkpELWqk", name: "IMG_1861" },
    { id: "1KFRdt5JIUnKh9G6iD_Qn0nZKhcZe30Re", name: "IMG_1862" },
    { id: "1q4QkLy862C-YBrJ7De-jV8-DMwoNhH3P", name: "IMG_1863" },
  ],
  "gamepad-1000": [
    { id: "1cTLr_HKi7Im-7oMcmPQ_0gcLbq_aCRyJ", name: "IMG_1831" },
    { id: "1-Uypb0c6wWefvYwTr48dUbHu0qgk8Wqc", name: "IMG_1832" },
    { id: "1I1DiAR820B4VAdYTLVcnEo8W91OxXAHV", name: "IMG_1833" },
    { id: "1TtDURHa1cKEANdCEp-4o0UTbjzHw21pq", name: "IMG_1834" },
    { id: "1pIH27ZHQioe72I4Z9rdoALe2yuMqNEzV", name: "IMG_1835" },
    { id: "1nshTI7upzfDdK7otSROxuztIJwLbZMtz", name: "IMG_1836" },
  ],
};

async function main() {
  for (const [folder, items] of Object.entries(FOLDERS)) {
    const dir = path.resolve(`public/products/retro-gaming/live/${folder}`);
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const url = `https://drive.google.com/thumbnail?id=${item.id}&sz=w1600`;
      const res = await fetch(url);
      if (!res.ok) {
        console.error(`Failed ${item.name}: HTTP ${res.status}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const outPath = path.join(dir, `${i + 1}-${item.name}.jpg`);
      fs.writeFileSync(outPath, buf);
      console.log(`Saved ${folder}/${i + 1}-${item.name}.jpg (${buf.length} bytes)`);
    }
  }
}

main().catch(console.error);
