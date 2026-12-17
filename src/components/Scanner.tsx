"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    };
  }
}
import { useEffect, useRef, useState } from "react";
import { More } from "@/components/More";
import { codeSentence, productTitle } from "@/lib/labels";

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

export function Scanner() {
  const [barcode, setBarcode] = useState("");
  const [codeText, setCodeText] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [history, setHistory] = useState<{ at: string; barcode: string; codeText: string; title: string }[]>([]);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const regionId = "yoshon-camera";
  const mode = useSearchParams().get("mode");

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

  return (
    <div className="space-y-4">
      <h1 className="serif text-4xl">Check</h1>
      <p>{mode === "photo" ? "Photograph the date printed on the package." : "Allow the camera when your phone asks."}</p>
      <div id={regionId} className={cameraOn ? "overflow-hidden rounded-2xl" : "hidden"} />
      <div id="yoshon-file-reader" className="hidden" />
      {cameraOn ? (
        <button className="action secondary" type="button" onClick={() => void stopCamera()}>Stop camera</button>
      ) : (
        <button className="action" type="button" onClick={() => void startCamera()}>Scan barcode</button>
      )}
      <label className="action secondary">
        Photo of the barcode
        <input className="hidden" type="file" accept="image/*" capture="environment" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onBarcodeFile(file);
        }} />
      </label>
      <label className="action secondary">
        Photo of the date
        <input className="hidden" type="file" accept="image/*" capture="environment" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onLotPhoto(file);
        }} />
      </label>
      <input className="field w-full" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Or type the barcode" inputMode="numeric" />
      <input className="field w-full" value={codeText} onChange={(event) => setCodeText(event.target.value)} placeholder="Or type the date" />
      <button className="action" type="button" onClick={() => void lookup()} disabled={Boolean(busy)}>Look up</button>
      {busy && <p>{busy}</p>}
      {error && <p>{error}</p>}

      {result && (
        <article className={`verdict ${tone}`}>
          <strong>{result.verdict?.result === "yoshon" ? "Yoshon" : result.verdict?.result === "chodosh" ? "Chodosh — avoid" : "Not confirmed"}</strong>
          <p>{codeSentence(result.verdict?.result)}</p>
          {top && <p>{productTitle(top.brand, top.name)}</p>}
          {top?.cutoffLabel && <p>{top.cutoffLabel}</p>}
          {!top && <p>No saved product matched this code.</p>}
          <More label="Sources">
            {result.openFoodFacts && <p>{result.openFoodFacts.brand} {result.openFoodFacts.name}</p>}
            {result.offError && <p>{result.offError}</p>}
            {top && (
              <>
                <p>{top.rule}</p>
                {top.codeHint && <p>{top.codeHint}</p>}
                {top.conditions && <p>{top.conditions}</p>}
                <p>{result.verdict?.detail}</p>
                <p><a className="underline" href={top.sourceUrl}>{top.primarySource}</a></p>
                <p>Checked {top.lastVerified}. <Link className="underline" href={`/products/${top.slug}`}>Full entry</Link></p>
              </>
            )}
            <p>{result.note}</p>
          </More>
        </article>
      )}

      {history.length > 0 && (
        <More label="Recent checks">
          <ul className="space-y-2">
            {history.map((item) => (
              <li key={item.at}>{item.title}</li>
            ))}
          </ul>
        </More>
      )}
    </div>
  );
}
