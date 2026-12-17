window.addEventListener("DOMContentLoaded", () => {
  const mainCanvas = document.getElementById("mainCanvas");
  const ctx = mainCanvas.getContext("2d");
  const histCanvas = document.getElementById("histCanvas");
  const hCtx = histCanvas.getContext("2d");

  let imgUtama = null;
  let imgKedua = null;
  let bufferAsli = null;
  let bufferSaatIni = null;
  let bufferTerdegradasi = null;

  function setStatus(teks) {
    document.getElementById("statusBar").textContent =
      `Kanvas: ${mainCanvas.width} × ${mainCanvas.height} px | Status: ${teks}`;
  }

  function buatCitraDefault() {
    const w = mainCanvas.width;
    const h = mainCanvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    simpanBufferAwal();
  }

  function simpanBufferAwal() {
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    bufferAsli = ctx.getImageData(0, 0, w, h);
    bufferSaatIni = new ImageData(new Uint8ClampedArray(bufferAsli.data), w, h);
    bufferTerdegradasi = null;
    renderKanvas();
    perbaruiHistogram();
  }

  function renderKanvas() {
    if (!bufferSaatIni) return;
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const splitAktif = document.getElementById("cekSplit").checked;

    ctx.putImageData(bufferSaatIni, 0, 0);
    if (splitAktif && bufferAsli) {
      const setengah = Math.floor(w / 2);
      ctx.putImageData(bufferAsli, 0, 0, 0, 0, setengah, h);
      ctx.save();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(setengah, 0);
      ctx.lineTo(setengah, h);
      ctx.stroke();
      ctx.restore();
    }
  }

  function muatFileKeImg(file, callback) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => callback(img);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  document.getElementById("cekSplit").addEventListener("change", renderKanvas);

  document.getElementById("inputCitra1").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    muatFileKeImg(file, (img) => {
      imgUtama = img;
      ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
      ctx.drawImage(imgUtama, 0, 0, mainCanvas.width, mainCanvas.height);
      simpanBufferAwal();
      setStatus(`Citra utama "${file.name}" dimuat`);
    });
  });

  document.getElementById("inputCitra2").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    muatFileKeImg(file, (img) => {
      imgKedua = img;
      setStatus(`Citra kedua "${file.name}" siap dipakai`);
    });
  });

  document.getElementById("btnSetKanvas").addEventListener("click", () => {
    const [w, h] = document.getElementById("ukuranKanvas").value.split("x").map(Number);
    mainCanvas.width = w;
    mainCanvas.height = h;
    if (imgUtama) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(imgUtama, 0, 0, w, h);
      simpanBufferAwal();
    } else {
      buatCitraDefault();
    }
    setStatus(`Resolusi kanvas diubah ke ${w}×${h} px`);
  });

  document.getElementById("btnReset").addEventListener("click", () => {
    if (!bufferAsli) return;
    bufferSaatIni = new ImageData(new Uint8ClampedArray(bufferAsli.data), mainCanvas.width, mainCanvas.height);
    renderKanvas();
    perbaruiHistogram();
    setStatus("Citra dikembalikan ke kondisi asli");
  });

  document.getElementById("btnSimpan").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "Hasil_UAS_PemulihanCitra_2517053019.png";
    a.href = mainCanvas.toDataURL("image/png");
    a.click();
  });

  function ambilDataCitraKedua() {
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    const tCtx = temp.getContext("2d");

    if (imgKedua) {
      tCtx.drawImage(imgKedua, 0, 0, w, h);
    } else {
      const grad = tCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#404040");
      grad.addColorStop(1, "#c0c0c0");
      tCtx.fillStyle = grad;
      tCtx.fillRect(0, 0, w, h);
    }
    return tCtx.getImageData(0, 0, w, h).data;
  }

  document.getElementById("btnGrayscale").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = d[i + 1] = d[i + 2] = gray;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Konversi RGB ke Grayscale");
  });

  document.getElementById("btnBiner").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    const t = parseInt(document.getElementById("sliderThresh").value, 10);
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const biner = gray >= t ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = biner;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus(`Konversi RGB ke Biner (Threshold = ${t})`);
  });

  document.getElementById("btnHSV").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255;
      const g = d[i + 1] / 255;
      const b = d[i + 2] / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;

      let h = 0;
      if (delta !== 0) {
        if (max === r) h = ((g - b) / delta) % 6;
        else if (max === g) h = (b - r) / delta + 2;
        else h = (r - g) / delta + 4;
        h *= 60;
        if (h < 0) h += 360;
      }
      const s = max === 0 ? 0 : delta / max;
      const v = max;

      d[i] = (h / 360) * 255;
      d[i + 1] = s * 255;
      d[i + 2] = v * 255;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Konversi RGB ke HSV");
  });

  document.getElementById("btnYCbCr").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      d[i] = y;
      d[i + 1] = cb;
      d[i + 2] = cr;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Konversi RGB ke YCbCr");
  });

  function operasiDuaCitra(jenis) {
    const d1 = bufferSaatIni.data;
    const d2 = ambilDataCitraKedua();
    for (let i = 0; i < d1.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const a = d1[i + c];
        const b = d2[i + c];
        if (jenis === "ADD") d1[i + c] = a + b;
        else if (jenis === "SUB") d1[i + c] = Math.abs(a - b);
        else if (jenis === "MUL") d1[i + c] = (a * b) / 255;
        else if (jenis === "DIV") d1[i + c] = (a / (b + 1)) * 255;
        else if (jenis === "AND") d1[i + c] = a & b;
        else if (jenis === "OR") d1[i + c] = a | b;
        else if (jenis === "XOR") d1[i + c] = a ^ b;
      }
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus(`Operasi Piksel: ${jenis}`);
  }

  document.getElementById("btnAdd").addEventListener("click", () => operasiDuaCitra("ADD"));
  document.getElementById("btnSub").addEventListener("click", () => operasiDuaCitra("SUB"));
  document.getElementById("btnMul").addEventListener("click", () => operasiDuaCitra("MUL"));
  document.getElementById("btnDiv").addEventListener("click", () => operasiDuaCitra("DIV"));
  document.getElementById("btnAND").addEventListener("click", () => operasiDuaCitra("AND"));
  document.getElementById("btnOR").addEventListener("click", () => operasiDuaCitra("OR"));
  document.getElementById("btnXOR").addEventListener("click", () => operasiDuaCitra("XOR"));

  document.getElementById("btnNOT").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = ~d[i] & 255;
      d[i + 1] = ~d[i + 1] & 255;
      d[i + 2] = ~d[i + 2] & 255;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Operasi Logika NOT");
  });

  document.getElementById("sliderBright").addEventListener("input", (e) => {
    document.getElementById("valBright").textContent = e.target.value;
  });
  document.getElementById("sliderContrast").addEventListener("input", (e) => {
    document.getElementById("valContrast").textContent = e.target.value;
  });

  document.getElementById("btnIntensitas").addEventListener("click", () => {
    const b = parseInt(document.getElementById("sliderBright").value, 10);
    const c = parseInt(document.getElementById("sliderContrast").value, 10);
    const factor = (259 * (c + 255)) / (255 * (259 - c));
    const src = bufferAsli.data;
    const dst = bufferSaatIni.data;

    for (let i = 0; i < src.length; i += 4) {
      dst[i] = factor * (src[i] - 128) + 128 + b;
      dst[i + 1] = factor * (src[i + 1] - 128) + 128 + b;
      dst[i + 2] = factor * (src[i + 2] - 128) + 128 + b;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus(`Brightness (${b}) & Contrast (${c})`);
  });

  document.getElementById("btnNegatif").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Image Negative");
  });

  document.getElementById("sliderThresh").addEventListener("input", (e) => {
    document.getElementById("valThresh").textContent = e.target.value;
  });

  document.getElementById("btnGlobalThresh").addEventListener("click", () => {
    const t = parseInt(document.getElementById("sliderThresh").value, 10);
    const d = bufferSaatIni.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = g >= t ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus(`Global Thresholding (T = ${t})`);
  });

  document.getElementById("btnAdaptiveThresh").addEventListener("click", () => {
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const src = bufferSaatIni.data;
    const grayArr = new Float32Array(w * h);

    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      grayArr[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
    }

    const r = 4;
    const cKonstanta = 7;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let count = 0;
        for (let ky = -r; ky <= r; ky++) {
          const ny = y + ky;
          if (ny < 0 || ny >= h) continue;
          for (let kx = -r; kx <= r; kx++) {
            const nx = x + kx;
            if (nx < 0 || nx >= w) continue;
            sum += grayArr[ny * w + nx];
            count++;
          }
        }
        const meanLokal = sum / count;
        const idx = y * w + x;
        const v = grayArr[idx] > meanLokal - cKonstanta ? 255 : 0;
        const p = idx * 4;
        src[p] = src[p + 1] = src[p + 2] = v;
      }
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Adaptive Thresholding (9×9)");
  });

  function transformasiGeometri(aksiFn, nama) {
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    temp.getContext("2d").putImageData(bufferSaatIni, 0, 0);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    aksiFn(w, h);
    ctx.drawImage(temp, 0, 0);
    ctx.restore();

    bufferSaatIni = ctx.getImageData(0, 0, w, h);
    renderKanvas();
    perbaruiHistogram();
    setStatus(`Geometri: ${nama}`);
  }

  document.getElementById("btnTranslasi").addEventListener("click", () => {
    transformasiGeometri(() => ctx.translate(30, 20), "Translasi (+30, +20)");
  });
  document.getElementById("btnRotasi").addEventListener("click", () => {
    transformasiGeometri((w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.rotate((30 * Math.PI) / 180);
      ctx.translate(-w / 2, -h / 2);
    }, "Rotasi 30°");
  });
  document.getElementById("btnScaleUp").addEventListener("click", () => {
    transformasiGeometri((w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.scale(1.25, 1.25);
      ctx.translate(-w / 2, -h / 2);
    }, "Scaling 1.25×");
  });
  document.getElementById("btnScaleDown").addEventListener("click", () => {
    transformasiGeometri((w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.scale(0.75, 0.75);
      ctx.translate(-w / 2, -h / 2);
    }, "Scaling 0.75×");
  });
  document.getElementById("btnFlipH").addEventListener("click", () => {
    transformasiGeometri((w) => {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }, "Flip Horizontal");
  });
  document.getElementById("btnFlipV").addEventListener("click", () => {
    transformasiGeometri((_, h) => {
      ctx.translate(0, h);
      ctx.scale(1, -1);
    }, "Flip Vertikal");
  });

  function perbaruiHistogram() {
    if (!bufferSaatIni) return;
    const d = bufferSaatIni.data;
    const total = d.length / 4;
    const hR = new Uint32Array(256);
    const hG = new Uint32Array(256);
    const hB = new Uint32Array(256);
    const hGray = new Uint32Array(256);

    let sR = 0, sG = 0, sB = 0, sGray = 0;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

      hR[r]++;
      hG[g]++;
      hB[b]++;
      hGray[gray]++;

      sR += r;
      sG += g;
      sB += b;
      sGray += gray;
    }

    document.getElementById("meanR").textContent = (sR / total).toFixed(1);
    document.getElementById("meanG").textContent = (sG / total).toFixed(1);
    document.getElementById("meanB").textContent = (sB / total).toFixed(1);
    document.getElementById("meanGray").textContent = (sGray / total).toFixed(1);

    const w = histCanvas.width;
    const h = histCanvas.height;
    hCtx.clearRect(0, 0, w, h);

    const mode = document.getElementById("modeHist").value;
    let maxVal = 1;

    if (mode === "gray" || mode === "norm") {
      for (let i = 0; i < 256; i++) {
        if (hGray[i] > maxVal) maxVal = hGray[i];
      }
      hCtx.fillStyle = mode === "norm" ? "#7c3aed" : "#334155";
      for (let i = 0; i < 256; i++) {
        const barH = (hGray[i] / maxVal) * (h - 4);
        hCtx.fillRect(i, h - barH, 1, barH);
      }
    } else {
      for (let i = 0; i < 256; i++) {
        if (hR[i] > maxVal) maxVal = hR[i];
        if (hG[i] > maxVal) maxVal = hG[i];
        if (hB[i] > maxVal) maxVal = hB[i];
      }
      const drawKanal = (arr, color) => {
        hCtx.fillStyle = color;
        for (let i = 0; i < 256; i++) {
          const barH = (arr[i] / maxVal) * (h - 4);
          hCtx.fillRect(i, h - barH, 1, barH);
        }
      };
      drawKanal(hR, "rgba(239, 68, 68, 0.45)");
      drawKanal(hG, "rgba(34, 197, 94, 0.45)");
      drawKanal(hB, "rgba(59, 130, 246, 0.45)");
    }
  }

  document.getElementById("modeHist").addEventListener("change", perbaruiHistogram);

  document.getElementById("btnHistStretch").addEventListener("click", () => {
    const d = bufferSaatIni.data;
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i] < minR) minR = d[i];
      if (d[i] > maxR) maxR = d[i];
      if (d[i + 1] < minG) minG = d[i + 1];
      if (d[i + 1] > maxG) maxG = d[i + 1];
      if (d[i + 2] < minB) minB = d[i + 2];
      if (d[i + 2] > maxB) maxB = d[i + 2];
    }

    for (let i = 0; i < d.length; i += 4) {
      d[i] = maxR === minR ? d[i] : ((d[i] - minR) * 255) / (maxR - minR);
      d[i + 1] = maxG === minG ? d[i + 1] : ((d[i + 1] - minG) * 255) / (maxG - minG);
      d[i + 2] = maxB === minB ? d[i + 2] : ((d[i + 2] - minB) * 255) / (maxB - minB);
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Histogram Stretching");
  });

  document.getElementById("btnHistMatch").addEventListener("click", () => {
    const d1 = bufferSaatIni.data;
    const d2 = ambilDataCitraKedua();
    const n = d1.length / 4;

    for (let c = 0; c < 3; c++) {
      const hist1 = new Uint32Array(256);
      const hist2 = new Uint32Array(256);
      for (let i = 0; i < d1.length; i += 4) {
        hist1[d1[i + c]]++;
        hist2[d2[i + c]]++;
      }

      const cdf1 = new Float64Array(256);
      const cdf2 = new Float64Array(256);
      cdf1[0] = hist1[0] / n;
      cdf2[0] = hist2[0] / n;
      for (let v = 1; v < 256; v++) {
        cdf1[v] = cdf1[v - 1] + hist1[v] / n;
        cdf2[v] = cdf2[v - 1] + hist2[v] / n;
      }

      const lut = new Uint8Array(256);
      for (let v = 0; v < 256; v++) {
        let best = 0;
        let minDiff = Math.abs(cdf1[v] - cdf2[0]);
        for (let j = 1; j < 256; j++) {
          const diff = Math.abs(cdf1[v] - cdf2[j]);
          if (diff < minDiff) {
            minDiff = diff;
            best = j;
          }
        }
        lut[v] = best;
      }

      for (let i = 0; i < d1.length; i += 4) {
        d1[i + c] = lut[d1[i + c]];
      }
    }
    renderKanvas();
    perbaruiHistogram();
    setStatus("Histogram Matching");
  });

  function hitungMSEdanPSNR(bufRef, bufTest) {
    const a = bufRef.data;
    const b = bufTest.data;
    let sumSq = 0;
    const totalKomponen = (a.length / 4) * 3;

    for (let i = 0; i < a.length; i += 4) {
      const dr = a[i] - b[i];
      const dg = a[i + 1] - b[i + 1];
      const db = a[i + 2] - b[i + 2];
      sumSq += dr * dr + dg * dg + db * db;
    }

    const mse = sumSq / totalKomponen;
    const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
    return { mse, psnr };
  }

  document.getElementById("sliderNoise").addEventListener("input", (e) => {
    document.getElementById("valNoise").textContent = `${e.target.value}%`;
  });

  document.getElementById("btnAddNoise").addEventListener("click", () => {
    const persen = parseInt(document.getElementById("sliderNoise").value, 10) / 100;
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    bufferSaatIni = new ImageData(new Uint8ClampedArray(bufferAsli.data), w, h);
    const d = bufferSaatIni.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = Math.random();
      if (r < persen / 2) {
        d[i] = d[i + 1] = d[i + 2] = 0;
      } else if (r < persen) {
        d[i] = d[i + 1] = d[i + 2] = 255;
      }
    }

    bufferTerdegradasi = new ImageData(new Uint8ClampedArray(d), w, h);
    const metrik = hitungMSEdanPSNR(bufferAsli, bufferSaatIni);
    document.getElementById("infoRestorasi").innerHTML =
      `Noise ${Math.round(persen * 100)}% | MSE: ${metrik.mse.toFixed(1)} | PSNR: ${metrik.psnr.toFixed(2)} dB`;

    renderKanvas();
    perbaruiHistogram();
    setStatus(`Noise Salt & Pepper (${Math.round(persen * 100)}%)`);
  });

  function jalankanMedianFilter(ukuranKernel) {
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const sumber = bufferTerdegradasi ? bufferTerdegradasi.data : bufferSaatIni.data;
    const output = ctx.createImageData(w, h);
    const dst = output.data;
    const half = Math.floor(ukuranKernel / 2);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const listR = [];
        const listG = [];
        const listB = [];

        for (let ky = -half; ky <= half; ky++) {
          const ny = Math.min(h - 1, Math.max(0, y + ky));
          for (let kx = -half; kx <= half; kx++) {
            const nx = Math.min(w - 1, Math.max(0, x + kx));
            const p = (ny * w + nx) * 4;
            listR.push(sumber[p]);
            listG.push(sumber[p + 1]);
            listB.push(sumber[p + 2]);
          }
        }

        listR.sort((a, b) => a - b);
        listG.sort((a, b) => a - b);
        listB.sort((a, b) => a - b);
        const mid = Math.floor(listR.length / 2);

        const outP = (y * w + x) * 4;
        dst[outP] = listR[mid];
        dst[outP + 1] = listG[mid];
        dst[outP + 2] = listB[mid];
        dst[outP + 3] = 255;
      }
    }

    bufferSaatIni = output;
    const metrik = hitungMSEdanPSNR(bufferAsli, bufferSaatIni);
    document.getElementById("infoRestorasi").innerHTML =
      `Median ${ukuranKernel}×${ukuranKernel} | MSE: ${metrik.mse.toFixed(1)} | PSNR: ${metrik.psnr.toFixed(2)} dB`;

    renderKanvas();
    perbaruiHistogram();
    setStatus(`Restorasi Median Filter ${ukuranKernel}×${ukuranKernel}`);
  }

  document.getElementById("btnMedian3").addEventListener("click", () => jalankanMedianFilter(3));
  document.getElementById("btnMedian5").addEventListener("click", () => jalankanMedianFilter(5));

  document.getElementById("sliderQuant").addEventListener("input", (e) => {
    document.getElementById("valQuant").textContent = e.target.value;
  });

  function hitungUkuranRLE(dataArr) {
    let runs = 0;
    for (let c = 0; c < 3; c++) {
      let prev = dataArr[c];
      runs++;
      for (let i = 4; i < dataArr.length; i += 4) {
        if (dataArr[i + c] !== prev) {
          runs++;
          prev = dataArr[i + c];
        }
      }
    }
    return (runs * 2) / 1024;
  }

  document.getElementById("btnLosslessRLE").addEventListener("click", () => {
    const d = bufferAsli.data;
    const rawKB = ((d.length / 4) * 3) / 1024;
    const rleKB = hitungUkuranRLE(d);
    const rasio = (rawKB / rleKB).toFixed(2);

    bufferSaatIni = new ImageData(new Uint8ClampedArray(d), mainCanvas.width, mainCanvas.height);
    document.getElementById("infoKompresi").innerHTML =
      `Mentah: ${rawKB.toFixed(1)} KB | RLE: ${rleKB.toFixed(1)} KB (${rasio}×, PSNR: ∞ dB)`;

    renderKanvas();
    perbaruiHistogram();
    setStatus("Kompresi Lossless RLE");
  });

  document.getElementById("btnLossyQuant").addEventListener("click", () => {
    const q = parseInt(document.getElementById("sliderQuant").value, 10);
    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const src = bufferAsli.data;
    const output = new ImageData(new Uint8ClampedArray(src), w, h);
    const dst = output.data;

    for (let i = 0; i < dst.length; i += 4) {
      dst[i] = Math.round(src[i] / q) * q;
      dst[i + 1] = Math.round(src[i + 1] / q) * q;
      dst[i + 2] = Math.round(src[i + 2] / q) * q;
    }

    bufferSaatIni = output;
    const rawKB = ((src.length / 4) * 3) / 1024;
    const lossyKB = hitungUkuranRLE(dst);
    const rasio = (rawKB / lossyKB).toFixed(2);
    const metrik = hitungMSEdanPSNR(bufferAsli, bufferSaatIni);

    document.getElementById("infoKompresi").innerHTML =
      `Mentah: ${rawKB.toFixed(1)} KB | Quant (${q}): ${lossyKB.toFixed(1)} KB (${rasio}×, PSNR: ${metrik.psnr.toFixed(2)} dB)`;

    renderKanvas();
    perbaruiHistogram();
    setStatus(`Kompresi Lossy Quantize (${q})`);
  });

  buatCitraDefault();
});
