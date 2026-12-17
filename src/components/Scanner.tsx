"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icons";
import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { VerdictHero } from "@/components/status";
import { codeSentence, productTitle } from "@/lib/labels";

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    };
  }
}

interface Match {
  slug: string;
  brand: string;
  name: string;
  status: string;
  current: boolean;
  season: string;
  country: string;
  cutoffLabel: string;
  rule: string;
  codeHint: string;
  conditions: string;
  sourceUrl: string;
  primarySource: string;
  lastVerified: string;
}

interface LookupResponse {
  openFoodFacts: { name: string; brand: string; categories: string } | null;
  offError: string;
  matches: Match[];
  verdict: { result: string; detail: string } | null;
  note: string;
  parsed: { gtin?: string; lot?: string; expiry?: string; production?: string };
}

const HISTORY = "yoshon-scan-history";

export function Scanner({ mode = null, embedded = false }: { mode?: string | null; embedded?: boolean }) {
  const [barcode, setBarcode] = useState("");
  const [codeText, setCodeText] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [history, setHistory] = useState<{ at: string; barcode: string; codeText: string; title: string }[]>([]);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const regionId = "yoshon-camera";

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(HISTORY) || "[]"));
    } catch {
      setHistory([]);
    }
    return () => {
      void scannerRef.current?.stop().catch(() => undefined);
    };
  }, []);

  function remember(title: string) {
    const next = [{ at: new Date().toISOString(), barcode, codeText, title }, ...history].slice(0, 20);
    setHistory(next);
    localStorage.setItem(HISTORY, JSON.stringify(next));
  }

  async function lookup(nextBarcode = barcode, nextCode = codeText) {
    setBusy("Checking.");
    setError("");
    try {
      const response = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode: nextBarcode, codeText: nextCode }),
      });
      const json = (await response.json()) as LookupResponse;
      setResult(json);
      const top = json.matches[0];
      remember(top ? `${top.brand} ${top.name}` : nextBarcode || nextCode || "No match");
    } catch {
      setError("Check failed. Try again.");
    } finally {
      setBusy("");
    }
  }

  async function stopCamera() {
    await scannerRef.current?.stop().catch(() => undefined);
    scannerRef.current = null;
    setCameraOn(false);
  }

  async function startCamera() {
    setError("");
    setCameraOn(true);
    const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
    const formats = [
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E,
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.CODE_128,
      Html5QrcodeSupportedFormats.CODE_39,
      Html5QrcodeSupportedFormats.QR_CODE,
      Html5QrcodeSupportedFormats.DATA_MATRIX,
    ];
    await new Promise((resolve) => window.setTimeout(resolve, 50));
    const scanner = new Html5Qrcode(regionId, { formatsToSupport: formats, verbose: false });
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 150 } },
        (decoded) => {
          setBarcode(decoded);
          void stopCamera();
          void lookup(decoded, codeText);
        },
        () => undefined,
      );
    } catch {
      setCameraOn(false);
      setError("Allow the camera in your phone settings, or type the code.");
    }
  }

  async function onBarcodeFile(file: File) {
    setBusy("Reading the barcode.");
    setError("");
    try {
      if (window.BarcodeDetector) {
        const detector = new window.BarcodeDetector({
          formats: ["upc_a", "upc_e", "ean_13", "ean_8", "code_128", "code_39", "qr_code", "data_matrix"],
        });
        const bitmap = await createImageBitmap(file);
        const found = await detector.detect(bitmap);
        if (found[0]?.rawValue) {
          setBarcode(found[0].rawValue);
          await lookup(found[0].rawValue, codeText);
          return;
        }
      }
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("yoshon-file-reader", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.DATA_MATRIX,
        ],
        verbose: false,
      });
      const decoded = await scanner.scanFile(file, false);
      setBarcode(decoded);
      await lookup(decoded, codeText);
    } catch {
      setError("No barcode was read. Type the numbers instead.");
    } finally {
      setBusy("");
    }
  }

  async function onLotPhoto(file: File) {
    setBusy("Reading the date. The first photo can take a moment.");
    setError("");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const recognized = await worker.recognize(file);
      await worker.terminate();
      const text = recognized.data.text.replace(/\s+/g, " ").trim();
      setCodeText(text);
      if (!text) setError("No date was read. Type the date from the package.");
    } catch {
      setError("The photo could not be read. Type the date instead.");
    } finally {
      setBusy("");
    }
  }

  const top = result?.matches[0];
  const tone = result?.verdict?.result === "yoshon" ? "yoshon" : "chodosh";
  const subtitle = mode === "photo" ? "Photograph the date printed on the package." : "Allow the camera when your phone asks.";

  const scanControl = cameraOn ? (
    <button className="row" type="button" onClick={() => void stopCamera()}>
      <span className="badge red"><Icon name="xmark" size={16} /></span>
      <span className="row-title">Stop camera</span>
    </button>
  ) : (
    <button className="row" type="button" onClick={() => void startCamera()}>
      <span className="badge blue"><Icon name="scan" size={16} /></span>
      <span className="row-title">Scan barcode</span>
      <Icon name="chevron" size={14} />
    </button>
  );

  const barcodePhoto = (
    <label className="row">
      <span className="badge blue"><Icon name="camera" size={16} filled /></span>
      <span className="row-title">Photo of the barcode</span>
      <Icon name="chevron" size={14} />
      <input className="hidden" type="file" accept="image/*" capture="environment" onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void onBarcodeFile(file);
      }} />
    </label>
  );

  const datePhoto = (
    <label className="row">
      <span className="badge orange"><Icon name="camera" size={16} filled /></span>
      <span className="row-title">Photo of the date</span>
      <Icon name="chevron" size={14} />
      <input className="hidden" type="file" accept="image/*" capture="environment" onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void onLotPhoto(file);
      }} />
    </label>
  );

  const body = (
    <div>
      {embedded ? <p className="subtitle">{subtitle}</p> : null}
      <div id={regionId} className={cameraOn ? "camera-frame" : "hidden"} />
      <div id="yoshon-file-reader" className="hidden" />
      <div className="group">
        {mode === "photo" ? datePhoto : scanControl}
        {mode === "photo" ? scanControl : barcodePhoto}
        {mode === "photo" ? barcodePhoto : datePhoto}
      </div>
      <div className="group" style={{ marginTop: 16 }}>
        <input className="field" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Or type the barcode" inputMode="numeric" autoComplete="off" />
        <input className="field" value={codeText} onChange={(event) => setCodeText(event.target.value)} placeholder="Or type the date" autoComplete="off" />
      </div>
      <button className="btn primary wide" type="button" onClick={() => void lookup()} disabled={Boolean(busy)}>Look up</button>
      {busy ? <p className="note">{busy}</p> : null}
      {error ? <p className="note warn">{error}</p> : null}

      {result ? (
        <div className="block">
          <VerdictHero
            tone={tone}
            label={result.verdict?.result === "yoshon" ? "Yoshon" : result.verdict?.result === "chodosh" ? "Chodosh — avoid" : "Not confirmed"}
            sentence={codeSentence(result.verdict?.result)}
            name={top ? productTitle(top.brand, top.name) : undefined}
          />
          {top?.cutoffLabel ? <p className="note">{top.cutoffLabel}</p> : null}
          {!top ? <p className="note plain">No saved product matched this code.</p> : null}
          <div className="group">
            <More label="Sources">
              {result.openFoodFacts ? <p>{result.openFoodFacts.brand} {result.openFoodFacts.name}</p> : null}
              {result.offError ? <p>{result.offError}</p> : null}
              {top ? (
                <>
                  <p>{top.rule}</p>
                  {top.codeHint ? <p>{top.codeHint}</p> : null}
                  {top.conditions ? <p>{top.conditions}</p> : null}
                  <p>{result.verdict?.detail}</p>
                  <p><a href={top.sourceUrl}>{top.primarySource}</a></p>
                  <p>Checked {top.lastVerified}. <Link href={`/products/${top.slug}`}>Full entry</Link></p>
                </>
              ) : null}
              <p>{result.note}</p>
            </More>
          </div>
        </div>
      ) : null}

      {history.length > 0 ? (
        <div className="group" style={{ marginTop: 16 }}>
          <More label="Recent checks">
            <ul>
              {history.map((item) => (
                <li key={item.at}>{item.title}</li>
              ))}
            </ul>
          </More>
        </div>
      ) : null}
    </div>
  );

  if (embedded) return body;
  return (
    <LargeTitle title="Check" subtitle={subtitle} back>
      {body}
    </LargeTitle>
  );
}
